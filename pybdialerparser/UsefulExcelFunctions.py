from openpyxl.styles import Border, Side, Font, PatternFill, Alignment
from openpyxl.worksheet.worksheet import Worksheet
from openpyxl.worksheet.page import PageMargins
from openpyxl.utils import range_boundaries
from openpyxl.worksheet.worksheet import Worksheet


import pandas as pd
import re

if __name__ == "UsefulExcelFunctions" :
    #=========================================================================================
    # Function Tests if Var Exists a return True if Yes and False if No 
    #=========================================================================================
    def doesVarExist(var_name):
        """Checks if a variable with the given name is defined."""
        try:
            eval(var_name)
            print(f"The variable '{var_name}' is defined.")
            return True
        except NameError:
            print(f"The variable '{var_name}' is not defined.")
            return False
    #=========================================================================================
    # Function to Test the CSV file has correct number of columns for processing?
    #   returns a boolean indicator of success
    #=========================================================================================
    def check_No_of_CSVColumns(fnameCSV, Dir_Path, nbrOfColumns=18):
        # open CSV file using pandas library
        fname_CSV   = Dir_Path + fnameCSV
        # create excel file copy using Pandas library  #print(CSV_Fname)
        file_CSV    = pd.read_csv( fname_CSV )
        columnCount = len(file_CSV.columns)
        # print(f"columnCount = {columnCount}") # used for debug
        return True if columnCount == nbrOfColumns else False # using ternary operator
    #=========================================================================================
    # Function used to save or writeout an MS-Excel file using Pandas library
    #=========================================================================================
    def write_excel(fnameExcel, sheetname, df):
        with pd.ExcelWriter(path=fnameExcel,engine='auto',mode='a', if_sheet_exists='replace') as writer:
            df.to_excel( excel_writer=writer, sheet_name=sheetname, index= None )
        return True
    #=========================================================================================
    # Function to align content of cell in range
    #=========================================================================================
    def align_cell_content(ws,thisRange, shrinkTexttofit=False, align_left_right='center', align_top_bottom='center', textwrap=False ):
        for row in ws[thisRange]:
            for cell in row:
                cell.alignment = Alignment(shrink_to_fit=shrinkTexttofit, horizontal=align_left_right, vertical=align_top_bottom, wrapText=textwrap)
        return True
    #=========================================================================================
    # Function to separate the number part of an MS-Excel Cell Designator (i.e "A1")
    #=========================================================================================
    def separate_number_chars(s):
        res = re.split('([-+]?\\d+\\.\\d+)|([-+]?\\d+)', s.strip())
        res_f = [r.strip() for r in res if r is not None and r.strip() != '']
        return res_f
    #=========================================================================================
    # Function set column widths contains default values for col_list and dim_list
    #=========================================================================================
    def set_column_widths(ws, col_list=[], dim_list=[]):
        # define all default lists
        if( col_list == [] ): # use default full range
            col_list = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L', 'M', 'N', 'O', 'P']
        if( dim_list == [] ): # use default width values
            dim_list = [12.2, 9.93, 11.97, 13.97, 7.94, 25.0, 7.67, 7.67, 7.67, 7.67, 7.67, 7.67, 7.67, 7.67, 7.67, 7.67]
        for i in range(len(col_list)):
            ws.column_dimensions[col_list[i]].width = dim_list[i]
            
        return True
    #=========================================================================================
    # Function to Sets specific border lines around each cell leaving intact any others.
    #=========================================================================================
    def set_border(ws, cell_range, bstyle='thin', bcolor='000000', bside='all'):
        for row in ws[ cell_range ]:
            for cell in row:
                Style = Side(border_style=bstyle, color=bcolor)
                if(bside == 'top'):
                    cell.border = Border(top=Style, bottom=cell.border.bottom, left=cell.border.left, right=cell.border.right)
                elif(bside == 'bottom'):
                    cell.border = Border(bottom=Style, top=cell.border.top, left=cell.border.left, right=cell.border.right)
                elif(bside == 'left'):
                    cell.border = Border(left=Style, right=cell.border.right, top=cell.border.top, bottom=cell.border.bottom)
                elif(bside == 'right'):
                    cell.border = Border(right=Style, left=cell.border.left, top=cell.border.top, bottom=cell.border.bottom)
                else:
                    cell.border = Border(top=Style, bottom=Style, left=Style, right=Style)
        return True
    #=========================================================================================
    # Function to Set an outline border around a cell range using medium thickness
    #=========================================================================================
    def cellRange_outline(ws, cell_range, bstyle='medium', bcolor='000000'):
        
        corner_UL = cell_range[0:cell_range.find(':')]
        corner_LR = cell_range[cell_range.find(':')+1:]
        brokenUp1 = separate_number_chars(corner_UL)
        brokenUp2 = separate_number_chars(corner_LR)
        corner_LL = brokenUp1[0] + brokenUp2[1]
        corner_UR = brokenUp2[0] + brokenUp1[1]
        topSide   = corner_UL + ":" + corner_UR
        leftSide  = corner_UL + ":" + corner_LL
        bottomSide = corner_LL + ":" + corner_LR
        rightSide  = corner_UR + ":" + corner_LR    

        strOutline = f'cellRange_outline(corner_UL={corner_UL}, corner_LL={corner_LL}, corner_LR={corner_LR}, corner_UR={corner_UR})'

        set_border(ws, topSide, bstyle=bstyle, bside="top", bcolor=bcolor)
        set_border(ws, bottomSide, bstyle=bstyle, bside="bottom", bcolor=bcolor)
        set_border(ws, leftSide, bstyle=bstyle, bside="left", bcolor=bcolor)
        set_border(ws, rightSide, bstyle=bstyle, bside="right", bcolor=bcolor)

        return True
    #=========================================================================================
    # Function set cells font attributes
    #=========================================================================================
    def set_cell_font(ws, cell_range, font_name='Calibri', font_size=11, bold=False, italic=False, color='000000', underline=None, strike=None):
        for row in ws[ cell_range ]:
            for cell in row:
                cell.font = Font(name=font_name, size=font_size, bold=bold, italic=italic, color=color, underline=underline, strike=strike)
        return True
    #=========================================================================================
    # Function to fill cells with background color (default color = light Gray)
    #=========================================================================================
    def set_cell_background(ws, cell_range, color='E1E4E6', pType="solid"):
        for row in ws[ cell_range ]:
            for cell in row:
                cell.fill = PatternFill(fill_type=pType, start_color=color, end_color=color)
        return True
    #=========================================================================================
    # Function to Merge cells
    #=========================================================================================
    def merge_cells(ws, cell_range,  align_left_right='center', align_top_bottom='center', textwrap=False):
        ws.merge_cells(cell_range)
        firstCell = cell_range[0:cell_range.find(':')]
        cell = ws[firstCell]
        cell.alignment = Alignment(horizontal=align_left_right, vertical=align_top_bottom, wrapText=textwrap)
        return True
    #=========================================================================================
    # Function: sets up page/printer settings.
    #   Defaults; Letter size, Landscape, Normal Margins, Tab Name, Fit all columns,
    #   center page Horizontally not vertically, Heading=TabName, Footer=Std w/page#.
    #=========================================================================================
    def setup_print_params(ws, print_area, paperSize=Worksheet.PAPERSIZE_LETTER, \
                        orientation=Worksheet.ORIENTATION_LANDSCAPE, margins="normal", Usefname=False):
        ws.print_area              = print_area 
        ws.page_setup.paperSize    = paperSize      # ws.PAPERSIZE_LETTER
        ws.page_setup.orientation  = orientation    # ws.ORIENTATION_LANDSCAPE

        def get_title():
            return '&[Tab]' if Usefname == False else '&[File]'

        if( margins == "narrow"):
            ws.page_margins = PageMargins(left=0.25, right=0.25, top=0.75, bottom=0.75, header=0.3, footer=0.3)
        elif( margins == "wide"):
            ws.page_margins = PageMargins(left=1, right=1, top=1, bottom=1, header=0.5, footer=0.5)
        elif( margins =="normal"):
            ws.page_margins = PageMargins(left=0.7, right=0.7, top=0.75, bottom=0.75, header=0.3, footer=0.3)

        ws.sheet_properties.pageSetUpPr.fitToPage = True # required to use fit to H/W properties
        ws.page_setup.fitToHeight  = 0
        ws.page_setup.fitToWidth   = 1
        ws.print_options.horizontalCentered = True
        ws.print_title_rows        = '$1:$1' # the first row
        ws.oddHeader.center.text   = ws.evenHeader.center.text = get_title()

        ws.oddFooter.left.text     = ws.evenFooter.left.text = "FCC, Inc. Confidential"
        ws.oddFooter.center.text   = ws.evenFooter.center.text = "&D"
        ws.oddFooter.right.text    = ws.evenFooter.right.text = "Page &P"

        return True
    #=========================================================================================
    # Function: Copies a range of cells include value, formulas, and formatting.
    #=========================================================================================
    def copy_range(src_ws: Worksheet, dest_ws: Worksheet, src_range: str, dest_start_cell: str):
        min_col, min_row, max_col, max_row = range_boundaries(src_range)
        dest_col, dest_row = range_boundaries(dest_start_cell + ':' + dest_start_cell)[:2]

        for row in range(min_row, max_row + 1):
            for col in range(min_col, max_col + 1):
                src_cell = src_ws.cell(row=row, column=col)
                dest_cell = dest_ws.cell(row=dest_row + (row - min_row), column=dest_col + (col - min_col))

                # Copy value, formula, and formatting
                dest_cell.value = src_cell.value
                if src_cell.has_style:
                    dest_cell._style = src_cell._style
    #=========================================================================================
