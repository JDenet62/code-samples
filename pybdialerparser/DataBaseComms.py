import pyodbc
from config import SCHED_DB_CONN
#from prettytable import from_db_cursor
from datetime import datetime

countby1    = 0
countby80   = 0
oldSortby   = ''
def ResetCounters(SortBy = ''):
    global countby1
    global countby80
    global oldSortby
    totalCnt =  countby1+(countby80 * 80)
    if(SortBy != '' and SortBy != oldSortby):
        if(totalCnt > 0): print(f"Total Count ={totalCnt/2}", end=None)
        print(f"\n\n{SortBy}")
        oldSortby = SortBy
    countby1    = 0
    countby80   = 0
    return
    
def ExecuteQuery(SQL, MultiRow = False, params = ()):
    global countby1
    global countby80
    results = True
    # Open a Connection to Database
    cnxn = pyodbc.connect(SCHED_DB_CONN, autocommit=True)
    # Create a new Cursor on the database connection
    cursor = cnxn.cursor()
    # Run SQL Query
    cursor.execute(SQL, params)   # values go in as parameters (?), never pasted into the SQL text
    # Read 1 row   
    if( SQL.startswith('SELECT') == True ): 
        if(MultiRow == True): results = cursor.fetchall()
        else: results = cursor.fetchone()
        if(countby1 % 2): print('.', end='')
        countby1 += 1
        if(countby1 > 159):
            countby1    = 0
            countby80   = countby80 + 1
            print('')
    
    # close
    cnxn.close()   
    return results

def getRecord(usid = '', phone = ''):
    if(usid == '' and phone == ''): print(f"usid={usid}, phone={phone}")
    # SQL query to run
    if( usid != '' ):
        SQL    = f"SELECT ID, USID, TR, FN, LN, Address1, CI, ST, ZP, HP, CP, Pick, County, email FROM dbo.Contacts WHERE USID=?"; params = (usid,)
    elif( phone != '' ):
        SQL    = f"SELECT ID, USID, TR, FN, LN, Address1, CI, ST, ZP, HP, CP, Pick, County, email FROM dbo.Contacts WHERE HP=? OR CP=?"; params = (phone, phone)
        
    row    = ExecuteQuery(SQL, False, params)
    return row

def getInitials(TeamNo):
    SQL    = f"""SELECT ci.CallersInitials FROM dbo.TeamIDS AS tid 
                 INNER JOIN dbo.CallersInitials AS ci ON (ci.ID = tid.team_callerID)
                 WHERE tid.TeamNumber=?"""
             
    row    = ExecuteQuery(SQL, False, (TeamNo,))
    
    return row[0]

def lookupAttemptType(attempt = ''):
    attempt = attempt.replace('Abandoned', 'No Answer')
    attempt = attempt.replace('Busy', 'Busy Signal')
    attempt = attempt.replace('Disconnected Number', 'Disconnected')
    attempt = attempt.replace('Not Interested', 'Refused')
    attempt = attempt.replace('Unknown', 'No Answer')
    attempt = attempt.replace('Voicemail', 'Answering Machine')
    attempt = attempt.replace('Wrong No', 'Wrong Number')
    
    attempt = attempt if( attempt.endswith('VM Drop') == False ) else 'Answering Machine'
    Attempts = ['Answering Machine', \
                'Busy Signal', \
                'Call Back Later', \
                'CBNR', \
                'Deceased', \
                'Disconnected', \
                'Do Not Call', \
                'Fax Number', \
                'Left Message', \
                'May Call Back', \
                'No Answer', \
                'Not Home', \
                'Refused', \
                'Remove From List', \
                'Spanish', \
                'Wrong Number' ]
    
    isValid = attempt in Attempts
    return attempt if(isValid == True) else None

def InsertAttempt( id, inits, AttemptType, TimeOfAction, Pick, USID, Human ):
    SQL    = "INSERT INTO dbo.Attempts ( AContactID, Initials, AttemptType, TimeOfAction, APick, AUSID, human) VALUES (?, ?, ?, ?, ?, ?, ?)"
    row    = ExecuteQuery(SQL, False, (id, inits, AttemptType, TimeOfAction, Pick, USID, Human))

    return row

def InsertNote( note_contactid, note_datetime, note_inits, note_body, note_rez = 3 ):
    SQL    = "INSERT INTO dbo.notes ( note_contactid, note_datetime, note_rez, note_inits, note_body ) " + \
            "VALUES (?, ?, ?, ?, ?)"
    row    = ExecuteQuery(SQL, False, (note_contactid, note_datetime, note_rez, note_inits, note_body))
    return row
