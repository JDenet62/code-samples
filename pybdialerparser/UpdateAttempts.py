# UpdateAttempts.py

"""
Revision Block:
- Version:     1.4 added Human checkbox processing
- Date:        [2025/03/17]
- Author:      [John Doucette]
- Description: This program extracts pertinent information row by row and
               interprets & posts Attempt statuses to the calling database
               using a report generated from the Batchdialer Web App.
               After each suceesfully dialed row completes it adds a green
               Check Mark to report by means of conditional formating. 
               Note it also prints out some req'd memo's for PICK updates.
- Changes: 
    - Initial release
"""

DebugFlag       = False  # ***************
WriteDB_Disable = False  # ***************
SortBy          = ''
def create_text_file(file_name, content):
    """Creates a text file with the specified name and writes the provided content to it."""
    try:
        with open(file_name, 'w') as file:
            file.write(content)
        print(f"Content successfully written to {file_name}.")
    except Exception as e:
        print(f"An error occurred: {e}")

import os
#import re
#import csv
import time
import json
import shutil
import warnings
import pandas as pd
import openpyxl as op
import win32print

from openpyxl.styles import PatternFill
from openpyxl.styles import Protection
from openpyxl.worksheet.datavalidation import DataValidation
from openpyxl.formatting.rule import IconSet, Rule, FormatObject
#from openpyxl.utils import FORMULAE,formulas
''' Commented out the below 2 lines as RichText mode doesn't appear to work with Excel Office 2010 '''
#from openpyxl.cell.text import InlineFont
#from openpyxl.cell.rich_text import TextBlock, CellRichText
''' Commented out the below 2 lines are used for debug only '''
# print(pd.__version__)
# print(op.__version__)

# import my library of utility functions
import pytz
import PDFMemo as pdf
import PHPposting as php
import DataBaseComms as DB
import UsefulExcelFunctions as utils
from config import SCHED_API_BASE, REPORTS_ROOT, TEAMS
import datetime

if __name__ == "__main__":
    # suppress annoying warnings emanating from openpyxl library when loading workbooks
    warnings.filterwarnings("ignore", category=UserWarning, module='openpyxl')
    #=========================================================================================
    # Function to convert a GMT datetime string into a local datetime string for SQL.
    #=========================================================================================
    def convertDatatimeFromGMT2Local(gmt_datetime_str):

        # Parse the datetime string into a datetime object
        datetime_obj = datetime.fromisoformat(gmt_datetime_str)

        # Convert to the desired local timezone (e.g., US/Central)
        local_timezone = pytz.timezone('US/Central')
        local_datetime_obj = datetime_obj.astimezone(local_timezone)

        # Format the datetime object into a string
        local_datetime_str = local_datetime_obj.strftime('%Y-%m-%d %H:%M:%S')
        
        return local_datetime_str
    #=========================================================================================
    # Function to search column headings to match a specfic column NAME and return the
    # column index in the heading row
    #=========================================================================================
    def search4ColumnIndex(ws, noCols2check, search4Name):
        for cell in ws[1]:
            if cell.value == search4Name:
                column_index = cell.column - 1  # Convert to zero-based index
                break

        if column_index is None:
            print(f"Header label '{search4Name}' not found.")  
            
        return column_index
    #=========================================================================================
    # Function which takes a column index and returns the column letter designator
    #=========================================================================================
    def search4ColumnLetter(col_Index):
        # Iterate over the rows in the sheet
        col_list = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L', 'M', 'N', 'O', 'P', 'Q', 'R', 'S', 'T', 'U', 'V', 'W', 'X','Y','Z']
        col_letter = col_list[col_Index]
        if( DebugFlag == True): print(f'col_letter = {col_letter}')
        return col_letter    
    #=========================================================================================
    # Function remove files from a directory-list of files that have already been processed.
    #=========================================================================================
    def removePreviouslyProcessedFiles(fnameList, directory):
        csvMatch = []
        if(fnameList != None and len(fnameList) > 0 ): 
            for fname in fnameList:
                if( fname.endswith(".csv") == True and (utils.check_No_of_CSVColumns(fname, directory, 20) == True or \
                                                        utils.check_No_of_CSVColumns(fname, directory, 24) == True)  ): csvMatch.append(fname)

        return csvMatch
    #=========================================================================================
    # Function to sort row lexicographically by first name 
    #=========================================================================================
    def alphabetizeSheetRowsbyColumn(filePath, sortByColName=[''], ascending=True):
        print(f'*** alphabetizeSheetRowsbyColumn({filePath},{sortByColName},{ascending})')
        df        = pd.read_excel(filePath)
        df_sorted = df.sort_values(by=sortByColName,axis=0,ascending=ascending)
        df_sorted.to_excel(filePath)
        return True           
    #=========================================================================================
    # Function to convert CSV to Excel File while renaming and repositioning columnsStyle
    #=========================================================================================
    def create_Excel_File(fnameCSV, dir_Path):
        print(f'*** Creating an EXCEL file and worksheet from {fnameCSV}')                
        # open CSV file using pandas library
        fname_CSV   = dir_Path + fnameCSV
        fname_Excel = dir_Path + fnameCSV[0:fnameCSV.find('.')] + ".xlsx"
        
        # create excel file copy using Pandas library
        CSV_File = pd.read_csv(fname_CSV)
        
        # create excel file copy using Pandas library
        CSV_File.to_excel(fname_Excel, index = None, header = True)

        df = pd.read_excel(fname_Excel)
        print(df.columns)
        # delete unwanted columns
        if "Mailing Zip" in df.columns:
            df = df.drop(columns = {"ID","Direction","Duration","Status","Email","Agent Name","Customer Name","Address","Zip","Mailing Address", "Mailing City", "Mailing State", "Mailing Zip", "Lists Count"}, axis = 1)
        else:            
            df = df.drop(columns = {"ID","Direction","Duration","Status","Email","Agent Name","Customer Name","Address","Zip","Lists Count"}, axis = 1)

        # rename column
        df = df.rename(columns = {"Call From": "DialerPhNo", \
                                  "Customer Number": "CustomerPH", \
                                  "Lists": "Calling List"})
        
        # add columns
        df['Enter']     =   df['Note']                          
        df['USID']      =   df['Note']
        if "County" in df.columns:
            df['SortBy']    =   df['County'] + ", " + df['State']
        else:
            df['SortBy']    =   df['City'] + ", " + df['State']
        
        # Ordering Columns
        df = df[["USID","CustomerPH","Call Result","Date/Time","DialerPhNo","Campaign Name","Calling List","Note","SortBy","Dialed","Enter"]]

        utils.write_excel(fname_Excel,"Sheet1", df)
       
        alphabetizeSheetRowsbyColumn(filePath=fname_Excel, sortByColName=['SortBy'])
        #alphabetizeSheetRowsbyColumn(filePath=fname_Excel, sortByColName=['Dialed'], ascending=False)

        return fname_Excel
    #=========================================================================================
    # Function to Format Main Worksheet page (i.e. Worksheet[0])
    #=========================================================================================
    def format_Main_Spreadsheet(fname_Excel):
        print('*** Formatting EXCEL Main Spreadsheet')
        # define functions unique to this main function
        #************************************************
        def EmptyTheColumn(ws, columnName):
            col_index   = search4ColumnIndex(ws, ws.max_column, columnName)
            col_Letter  = search4ColumnLetter(col_index)
            range    = col_Letter + '2:' + col_Letter + str(ws.max_row)
            # clear out ENTERED Column
            for row in ws[range]: 
                for cell in row: cell.value = ''
            return
        
        def ApplyConditionalFormat4Column(ws, columnName):
            col_index   = search4ColumnIndex(ws, ws.max_column, columnName)
            col_Letter  = search4ColumnLetter(col_index)
            cf_Range    = col_Letter + '2:' + col_Letter + str(ws.max_row)
            first       = FormatObject(type='percent', val=0)
            second      = FormatObject(type='percent', val=33)
            third       = FormatObject(type='percent', val=67)
            iconSet     = IconSet(iconSet='3Symbols2', cfvo=[first,second,third], showValue=False, percent=True, reverse=False, )
            cellRule    = Rule(type='iconSet', iconSet=iconSet)
            ws.conditional_formatting.add(cf_Range, cellRule)
            return
        #*************************************************    
        # open the workbook    
        wb          = op.load_workbook(fname_Excel)
        
        # get the first worksheet in the workbook
        ws1         = wb.worksheets[0]
        
        # delete the first column place there after sorting occurred
        ws1.delete_cols(idx=1) 
        
        # calculate the full range of the ws
        PrintArea1  = "A1:K" + str(ws1.max_row)

        # set page Title
        posNo       = fname_Excel.rindex('\\')
        ws1.title   = (fname_Excel.replace('.xlsx',''))[posNo+2]
        wsprops     = ws1.sheet_properties

        # set Tab Color
        Cyan        = "FF0172BA"
        wsprops.tabColor = Cyan
        
        # enable Print Headings
        ws1.print_options.headings = True
        ws1.page_setup.orientation = ws1.ORIENTATION_LANDSCAPE
        
        # prepare the First column to populate
        EmptyTheColumn(ws1, 'USID')
        # prepare the Check Mark Columns
        EmptyTheColumn(ws1, 'Enter')
        
        # setup condition formating for Enter column for ICON set.
        ApplyConditionalFormat4Column(ws1, 'Enter')
        
        # # set page and print params
        utils.setup_print_params(ws1, PrintArea1, margins="narrow", Usefname=True)
    
        utils.set_border(ws1, PrintArea1)

        utils.set_column_widths(ws=ws1,col_list=['A','B','C','D','E','F','G','H', 'I', 'J','K'],dim_list=[9.2, 11.2, 25.5, 18.5, 11.2, 36.5, 30.2, 26.0, 20.5, 7.0, 7.0])
                             
        # bold outline around print area
        ColumnGrpArea = "A1:B" + str(ws1.max_row)       
        utils.cellRange_outline(ws1, ColumnGrpArea, bstyle='medium')
        ColumnGrpArea = "C1:C" + str(ws1.max_row)
        utils.cellRange_outline(ws1, ColumnGrpArea, bstyle='medium')
        ColumnGrpArea = "D1:G" + str(ws1.max_row)
        utils.cellRange_outline(ws1, ColumnGrpArea, bstyle='medium')
        ColumnGrpArea = "H1:H" + str(ws1.max_row)
        utils.cellRange_outline(ws1, ColumnGrpArea, bstyle='medium')
        ColumnGrpArea = "I1:K" + str(ws1.max_row)
        utils.cellRange_outline(ws1, ColumnGrpArea, bstyle='medium')
        
        # double line border under headings
        RowGrpArea = "A1:K1"
        utils.set_border(ws1, RowGrpArea, bstyle='double', bside='bottom')

        ColumnGrpArea = "A1:A" + str(ws1.max_row)
        utils.align_cell_content(ws1,ColumnGrpArea,False,'center','bottom')

        # center checkbox column       
        ColumnGrpArea = "J1:K" + str(ws1.max_row)
        utils.align_cell_content(ws1,ColumnGrpArea,False,'center','bottom')

        # Make Comment column format TEXT with Shrink text to fit on.
        # thisRange = "F2:F" + str(ws.max_row)
        # utils.align_cell_content(True, 'left', 'bottom', False)
    
        # # freeze the top row
        ws1.freeze_panes = 'A2'

        # # Save all ws changes
        wb.save(fname_Excel)
        
        wb.close()
               
        return True
    #=========================================================================================
    # Function to Parse each remaining column of the paired down Excel report. Then after
    # gather the P'S & Q's of each row insert or log the AttemptType along with any other notes
    #=========================================================================================
    def parseReportLogAttempts(fname_Excel):
        
        print(f'parsingReportAttempts({fname_Excel})')

        global WriteDB_Disable
                
        if(WriteDB_Disable == True): print('*** Disable Writing out to the SQL Tables!! ***')

        def is_queue_stuck(printer_name, timeout=60):
            handle = win32print.OpenPrinter(printer_name)
            try:
                start_time = time.time()
                while True:
                    jobs = win32print.EnumJobs(handle, 0, -1, 1)
                    if not jobs:
                        print("No jobs in the queue.")
                        return False

                    for job in jobs:
                        status = job['Status']
                        if status & win32print.JOB_STATUS_ERROR:
                            print("Job has an error.")
                            return True
                        if status & win32print.JOB_STATUS_PRINTING:
                            print("Job is printing.")
                        if status & win32print.JOB_STATUS_PAUSED:
                            print("Job is paused.")
                            return True

                    # Check if the timeout has been exceeded
                    if time.time() - start_time > timeout:
                        print("Queue might be stuck.")
                        return True

                    time.sleep(5)  # Wait before checking again
            finally:
                win32print.ClosePrinter(handle)
        
        def printMemo(recno, schedInit, aType):
            print("\nprintMemo()")
            # get record P's & Q'S
            jsondata    = {'USID': recno}
            URL         = f"{SCHED_API_BASE}/get_single_record_byID_with_notes_nonull.php?thisID={jsondata['USID']}"
            replydata   = php.sendJSONtoPHP(jsondata, URL, type=2)[0]
            # print(replydata)
            data        = json.loads( json.dumps(replydata).replace("'", '"') )
            #print(f"data = {str(data)}") # for debugging code

            # Create a PDF printMemo
            filename    = "printMemo.pdf"           
            pdf.create_pdf(filename, aType, data, schedInit)
            print("pdf sent to printer...")

            # Print the PDFmemo to the printer    
            completed   = False
            try:
                # Send the file to the printer
                os.startfile(filename, 'print')
                print("Print job sent.")
                # Pause 5 seconds
                time.sleep(5)
                # Obtain the default printer name
                printer_name = win32print.GetDefaultPrinter()
                # Check if the print queue is stuck
                if is_queue_stuck(printer_name):
                    print("The print queue is stuck or has an error.")
                else:
                    print("The print queue is functioning normally.")
                    completed = True
            except Exception as e:
                print(f"An error occurred while printing: {e}")
    
            return completed
        
        def isPrintMemoReqd(aType):
            if   (aType == 'Deceased'): return True
            elif (aType == 'Remove From List'): return True
            elif (aType == 'Wrong Number'): return True
            elif (aType == 'CNBR'): return True
            elif (aType == 'Scheduled'): return True
            elif (aType == 'Spanish'): return True
            else: return False
            
        def isAttemptHumanBound(aType):
            if   (aType == 'Not Home'): return "1"
            elif (aType == 'Scheduled'): return "1"
            elif (aType == 'CNBR'): return "1"
            elif (aType == 'Wrong Number'): return "1"
            elif (aType == 'May Call Back'): return "1"            
            elif (aType == 'Call Back Later'): return "1"
            elif (aType == 'Spanish'): return "1"
            elif (aType == 'Deceased'): return "1"
            elif (aType == 'Refused'): return "1"
            elif (aType == 'Do Not Call'): return "1"
            else: return "0"
            
 
        # get the first workbook    
        wb = op.load_workbook(fname_Excel)
        
        # get the first worksheet
        ws1 = wb.worksheets[0]

        # # calculate the full range of the ws
        # PrintArea1 = "A1J" + str(ws1.max_row)

        # USID_ColNo                   = int(search4ColumnIndex(ws1, ws1.max_column, "USID")) + 1
        CustomerPH_ColNo               = int(search4ColumnIndex(ws1, ws1.max_column, "CustomerPH")) + 1
        AttemptType_ColNo              = int(search4ColumnIndex(ws1, ws1.max_column, "Call Result")) + 1
        dateTimeOfAction_ColNo         = int(search4ColumnIndex(ws1, ws1.max_column, "Date/Time")) + 1
        print(f'dateTimeOfAction_ColNo = {dateTimeOfAction_ColNo}')
        # DialerPhNo_ColNo             = int(search4ColumnIndex(ws1, ws1.max_column, "DialerPhNo")) + 1
        # CampaignName_ColNo           = int(search4ColumnIndex(ws1, ws1.max_column, "Campaign Name")) + 1
        CallingList_ColNo              = int(search4ColumnIndex(ws1, ws1.max_column, "Calling List")) + 1
        Note_ColNo                     = int(search4ColumnIndex(ws1, ws1.max_column, "Note")) + 1
        # SortBy_ColNo                 = int(search4ColumnIndex(ws1, ws1.max_column, "SortBy")) + 1
        Dialed_ColNo                   = int(search4ColumnIndex(ws1, ws1.max_column, "Dialed")) + 1
        Enter_ColNo                    = int(search4ColumnIndex(ws1, ws1.max_column, "Enter")) + 1   
                
        for row_index, row in enumerate(ws1.iter_rows(min_row=2, max_row=ws1.max_row), start=2):
            recd                = ''
            Pick                = ''
            TeamName            = ''
            CustomerPH          = ''
            
            usid                = ''
            id                  = ''
            inits               = ''
            AttemptType         = '' 
            dateTimeOfAction    = ''
            CallerList          = ''
            Note                = ''
            Dialed              = ''
            printThisMemo       = False

            global SortBy
            sbindex             = search4ColumnIndex(ws1, ws1.max_column, "SortBy")
            sbletter            = search4ColumnLetter(sbindex)
            sbCellLoc           = sbletter + str(row_index)
            sbNewValue          = ws1[sbCellLoc].value
          
            # helps running prinout remember what City and St.
            if(SortBy != sbNewValue): 
                SortBy = sbNewValue
                DB.ResetCounters(SortBy)
            
            for col_index, cell in enumerate(row, start=1):
                # assure no rogue values
                if( cell.value == None ): cell.value = ""
                if( isinstance(cell.value, int) == True ): cell.value = f'{str(cell.value)}'
                if( type(cell.value) == type(' ') and cell.value != ''): cell.value = cell.value.strip() # remove leading trailing white spaces
                
                # Gather Column values
                # if   col_index == USID_ColNo: continue
                if col_index == CustomerPH_ColNo:
                    phone            = cell.value
                    # assure phone number is formated with dashes otherwise format it.
                    CustomerPH       = phone if(phone.count('-') == 3) else (phone[0:3] + '-' + phone[3:6] + '-' + phone[6:])
                    try:
                        recd         = DB.getRecord('', CustomerPH)
                        if(recd != None):
                            id               = recd[0]
                            usid             = recd[1]
                            Pick             = recd[11]
                        else:
                            break
                    except recd: 
                        print(f'***ERROR {CustomerPH} failed looking up the record')
                        print(recd)
                        break
                    except recd[0]:
                        print(f'***ERROR recd[0] empty in the record')
                        break
                    except recd[1]:
                        print(f'***ERROR recd[1] empty in the record')
                        break
                    except recd[11]:
                        print(f'***ERROR recd[11] empty in the record')
                        break
                    continue
                elif col_index == AttemptType_ColNo:
                    Call_Result      = cell.value
                    AttemptType      = DB.lookupAttemptType(Call_Result)
                    printThisMemo    = isPrintMemoReqd(AttemptType)
                    continue
                elif col_index == dateTimeOfAction_ColNo:
                    dateTimeOfAction = cell.value[0:len(cell.value)-10]
                    continue
                # elif col_index == DialerPhNo_ColNo : continue
                # elif col_index == CampaignName_ColNo: continue
                elif col_index == CallingList_ColNo:
                    CallerList      = cell.value
                    TeamName        = CallerList.split('_')[0]
                    TeamNo          = TeamName.replace('Team','')
                    inits           = DB.getInitials(TeamNo)                   
                    continue
                elif col_index == Note_ColNo:
                    Note = cell.value
                    continue
                # elif col_index == SortBy_ColNo: continue
                elif col_index == Dialed_ColNo:
                    Dialed = cell.value
                    continue
                elif col_index == Enter_ColNo:
                    #=== Writeout USID column field == 
                    ref = 'A'+ str(row_index)
                    ws1[ref].value  = str(usid)
                    #=== Only Write records which have been dialed ===                                       
                    if(Dialed == 'True'):
                        if(DebugFlag == True): 
                            print('\nParameter below for Insert Attempt')                
                            print(f'id              = {id}')
                            print(f'inits           = {inits}')
                            print(f'AttemptType     = {AttemptType}')
                            print(f'dateTimeOfAction    = {dateTimeOfAction}')
                            print(f'Pick            = {Pick}')
                            print(f'usid            = {usid}')
                        elif( WriteDB_Disable == False and AttemptType != "Scheduled" ): DB.InsertAttempt( id, inits, AttemptType, dateTimeOfAction, Pick, usid, (isAttemptHumanBound(AttemptType)) )
                        cell.value      = 1
                        # get the file name without the dir path
                        splitIndex      = fname_Excel.rfind('\\')
                        fnameOnly       = fname_Excel[splitIndex + 1:]
                        Message         = f'[ {dateTimeOfAction} ] {fnameOnly}'
                        if( DebugFlag == True ):
                            print('\nParameter below for Inserting a NOTE')               
                            print(f'id              = {id}')
                            print(f'dateTimeOfAction    = {dateTimeOfAction}')
                            print(f'inits           = {inits}')
                            print(f'Message         = {Message}')
                        elif( WriteDB_Disable == False ):
                            DB.InsertNote( id, dateTimeOfAction, inits, Message)
                            if(AttemptType == "Wrong Number" or AttemptType == 'Wrong No'):
                                Message = f'Phone Number to remove is {CustomerPH}'
                                DB.InsertNote( id, dateTimeOfAction, inits, Message)                           
                        cell.value      = 2                  
                        if( Note and Note != "" ): 
                            if DebugFlag == True :
                                print('\nParameter below for Inserting a NOTE') 
                                print(f'id              = {id}')
                                print(f'dateTimeOfAction    = {dateTimeOfAction}')
                                print(f'inits           = {inits}')
                                print(f'Note            = {Note}')
                            elif( WriteDB_Disable == False ): DB.InsertNote( id, dateTimeOfAction, inits, Note)
                        cell.value      = 3
                        wb.save(fname_Excel)
                        if(WriteDB_Disable == False and printThisMemo == True): 
                            print(f'printMemo({usid}) has completed') if printMemo(usid, inits, AttemptType) == True else print(f'printMemo({usid}) FAILed to complete')
                            time.sleep(8)   
                    continue
                else: continue
        SortBy='*** Completed ***'
        DB.ResetCounters(SortBy)        
        wb.save(fname_Excel)
        wb.close()
        
        return True
    #=========================================================================================
    # Function specific to archiving Report.CSV file.
    #=========================================================================================
    def archiveReportCSVfile(fnameCSV, directory):
        fname_CSV       = directory + fnameCSV
        archive_folder  = directory + "Archive"
        print(f'archiveReportCSVffile({fname_CSV})')
        # open CSV file using pandas library
        try:
            # Ensure the Archive folder exists
            if not os.path.exists(archive_folder):
                os.makedirs(archive_folder)
            
            # Construct the destination file path
            destination_file = os.path.join(archive_folder, os.path.basename(fnameCSV))
            
            # Move the file
            shutil.move(fname_CSV, destination_file)
            print("Archiving was successfully")
        except Exception as e:
            print(f"An error occurred while moving the file: {e}")
            return False
        return True 
    #=========================================================================================
    # Function specific to ???.
    #=========================================================================================
    def CopyStatsSectionOver(filePathExcel):
        return True
    #=========================================================================================
    # Function specific to preparing the google drive .CSV texting file.
    #=========================================================================================
    def createReportingFile(team, directory):
        print(f"\n======================== Team{team} ==========================\n")
        global Scheduler
        noProblems = False
        if( os.path.isdir(directory) == True ):
            # get filename list from directory specified
            fnameList = os.listdir(directory)       
            # weed out Archieve folder and Thumbs.db
            if "Archive" in fnameList: fnameList.remove('Archive')
            if "Thumbs.db" in fnameList: fnameList.remove('Thumbs.db') 
            # process the rest of the file list    
            print(f'Examining Directory List of File Names for those requiring processing')
            if(DebugFlag == True): print(f'fnameList={fnameList}')
            fnameList = removePreviouslyProcessedFiles(fnameList, directory)
            if(DebugFlag == True): print(f'PairedDown fnameList={fnameList}')           
            if( len(fnameList) > 0 ):
                for fname in fnameList:
                    print(f"File {fname} is .CSV and has the correct number of columns")
                    excel_Fname = create_Excel_File(fname, directory)
                    noProblems  = format_Main_Spreadsheet(excel_Fname)
                    if( noProblems == True ): noProblems = parseReportLogAttempts(excel_Fname)
                    if( noProblems == True ): noProblems = CopyStatsSectionOver(excel_Fname)
                    if( noProblems == True ): noProblems = archiveReportCSVfile(fname, directory)
            else: print(f"Directory Param is Bad {directory} or has no Files")

        return noProblems
    #=========================================================================================
    # Main Function to Orchestrate the process steps and Formatting
    #=========================================================================================
    def main():       
        teamList = TEAMS  # list of Teams to check for updates
        #teamList = [8]   # for debug isolation
        for team in teamList:
            directory = os.path.join(REPORTS_ROOT, f"Team{team}") + os.sep
            print( f'Directory={directory}' )      
            print( f'Done = {createReportingFile(team, directory)}\n' ) # run everything here
    #=========================================================================================

# Main Program starts here 
main()
