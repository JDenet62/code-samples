
import requests
#print(requests.__version__)
import json
#import os

from config import BATCHDIALER_API_KEY as apikey
stats = {
    'Disconnected'          : 0,
    'Left Message'          : 0,
    'No Answer'             : 0,
    'Call Back Later'       : 0,
    'Wrong Number'          : 0,
    'Do Not Call'           : 0,
    'Faxnumber'             : 0,
    'Not Home'              : 0,
    'Scheduled'             : 0,
    'CNBR'                  : 0,
    'May Call Back'         : 0,
    'Spanish'               : 0,
    'Busy Signal'           : 0,
    'Deceased'              : 0,
    'Refused'               : 0,
    'Abandoned'             : 0
}
def getFromBatchDialer(URL, params = {}):
    headers = { 'Accept':'application/json', 'X-ApiKey': f'{apikey}' } 
    r = requests.get(url=URL, headers=headers, params=params)   
#    print(f'{URL} ***Reply StatusCode = {r.status_code}')
    data  = r.text
#    print(f'data= {str(data)}',)       
    reply = [] if(data == None or len(data) == 0 or data == '[]') else data
    r.close()
    return reply

def postToBatchDialer(jsondata,URL):
    rawdata = json.dumps(jsondata)
    data    = rawdata.replace("'",'"')
    headers = { "X-ApiKey": f"{apikey}", "Content-Type":"application/json", "Accept":"application/json" } 
    r = requests.post(url=URL, data=data, headers=headers)
#    print(f'***Reply StatusCode = {r.status_code}')
    data  = r.text
#    print(f'data= {str(data)}',)       
    reply = [] if(data == None or len(data) == 0 or data == '[]') else data
    r.close()
    return reply

#*****************************************************************************************************************************
def check_nested_key_value(list_of_dicts, outer_key, inner_key, value_to_check):
    matching_dicts = []
    for dictionary in list_of_dicts:
        if outer_key in dictionary and isinstance(dictionary[outer_key], dict): #check if outer_key exists and is a dictionary
            nested_dict = dictionary[outer_key]
            if inner_key in nested_dict and nested_dict[inner_key] == value_to_check:
                matching_dicts.append(dictionary)
    return matching_dicts

def postSearchFilter(status):
    jsondata = {
        "sortfield": "campaigns.id",
        "sortdir": "asc",
        "pagelength": 2,
        "page": 1,
        "filter" : {
            "status": status
        }
    }
    URL = 'https://app.batchdialer.com/api/campaigns/search'
    print( postToBatchDialer(jsondata,URL) )  

def getCampaignLists(rawData=False):
    ActiveCampaignListIDs = []
    URL = 'https://app.batchdialer.com/api/campaigns'
    if(rawData == True): return getFromBatchDialer(URL)
    campaignLists = json.loads(getFromBatchDialer(URL))
#    print(campaignLists)
    for campaign in campaignLists:
        ActiveCampaignListIDs.append({'id':campaign['id'], 'name':campaign['name']})
        
    return ActiveCampaignListIDs

# The below function does not work with API-key
# def getAgentsUserList():
#     ActiveAgentListIDs = []
#     URL = 'https://app.batchdialer.com/api/users'
#     agentLists = json.loads(getFromBatchDialer(URL=URL))
#     print(agentLists)
#     # for agent in agentLists:
#     #         if(agent['AgentFeatures'] == 1): ActiveAgentListIDs.append({'id':agent['id'], 'name':agent['name']})
#     return ActiveAgentListIDs
        
def getAgentList(data=None, rawData=False):
    ActiveAgentListIDs = []
    URL = 'https://app.batchdialer.com/api/report/public/agents'
    if(rawData == True): return postToBatchDialer(jsondata=data,URL=URL)
    agentLists = json.loads(postToBatchDialer(jsondata=data,URL=URL))
 #   print(agentLists)
    for agent in agentLists:
            ActiveAgentListIDs.append({'id':agent['id'], 'name':agent['firstname'] + " " +agent['lastname'] })
            
    return ActiveAgentListIDs
      
def getCallerLists(rawData=False):
    ActiveCallListIDs = []
    URL = 'https://app.batchdialer.com/api/lists'
    if(rawData == True): return getFromBatchDialer(URL)
    callLists =  json.loads(getFromBatchDialer(URL))
#    print(callLists)
    for callList in callLists:
        ActiveCallListIDs.append({callList['id'] : callList['name'], "contactscount": callList['contactscount']})
    return ActiveCallListIDs
            
def whichTimeZone(utctime = '-06:00'):
    TimeZone =''
    if  (utctime == '-04:00'): 
        TimeZone = "*** Alantic Standard Time (2 Hrs Ahead) ***"
    elif(utctime == '-05:00'): 
        TimeZone = "*** Eastern Standard Time (1 Hrs Ahead) ***"
    elif(utctime == '-06:00'): 
        TimeZone = "*** Central Standard Time ( Same Time ) ***"
    elif(utctime == '-07:00'): 
        TimeZone = "*** Mountain Standard Time (1 Hrs Behind) ***"
    elif(utctime == '-08:00'): 
        TimeZone = "*** Pacific Standard Time (2 Hrs Behind) ***"
    elif(utctime == '-09:00'): 
        TimeZone = "*** Alaska Standard Time (3 Hrs Behind) ***"
    else:
        TimeZone = "No Match"
    return TimeZone

def clearStats():
    for key in stats.keys():
        stats[key] = 0

def updateStats(status = ''):
    for key in stats.keys():
        if(status == key): stats[key] += 1
        
def displayDispositionBreakdown(campaignID):
    print( f'\nDisposition Breakdown for Records in CampaignID = {campaignID}')
    print('---------------------------------------------------------')
    for key in stats.keys():
        if(stats[key] > 0):
            print(f'{key} = {stats[key]}')
    print('')
            
def processCampaignRecords(campaignID, currDate, quiet=True):
    clearStats()
    URL         = 'https://app.batchdialer.com/api/cdrs'
    # First, get total number of pages to iterate
    Params      = {"pagelength":"50","page":"1","callDate":currDate,"direction":"outbound"}
    initialread = json.loads(getFromBatchDialer(URL, params=Params))
    totalPages  = initialread["totalPages"]
    # Iterate and Read each of the pages for that date into one Array
    whoRay      = [] 
    for page in range(1,totalPages+1):
        Params  = {"pagelength":"50","page":page,"callDate":currDate,"direction":"outbound"}
        nextRay = json.loads(getFromBatchDialer(URL, params=Params))
        if( nextRay ): whoRay.append(nextRay['items'])
        
    # parse out or filter the specific campaign records into an Array
    count  = 0
    campaignRay = []
    for who in whoRay: campaignRay.append( check_nested_key_value(list_of_dicts=who, outer_key="campaign", inner_key="id", value_to_check=campaignID) )

    # parse the campaign record information and update the database
    for page in campaignRay:
        for record in page:
            if(quiet == False):
                print( f"Campaign Name  = {record["campaign"]["name"]}" )
                print( f"CustomerNumber = {record['customerNumber']}" )
                timezone = str( (record['callStartTime'])[-6:] )
                print( whichTimeZone(timezone) )
                print( f"callStartTime  = [{record['callStartTime']}]")
                print( f"callEndTime    = [{record['callEndTime']}]" )
                print( f"dispostion     = {record['disposition']}")
                print( f"duration       = {record['duration']}" )
                print( f"\t{record['contact']['firstname']} {record['contact']['lastname']}")
                print( f"\t{record['contact']['address']}" )
                print( f"\t{record['contact']['city']}, {record['contact']['state']} {record['contact']['zip']}" )
                if(len(record['comments']) > 0):
                    for note in record['comments']: print( f"notes = {note}" )
                print('---------------------------------------------------------')
            updateStats(record['disposition'])
            count = count + 1
                
    print('---------------------------------------------------------')
    print(f"total Pages = {totalPages} Total Records = {count} CampaignID = {campaignID}")
    print('---------------------------------------------------------')        

    return count

# debug testing of posting to API
# URL = 'https://app.batchdialer.com/api/report/public/agents'
# jsondata = { "daterange" : { 
#     "from" : "2025-04-08T06:00:00+00:00",
#     "to": "2025-04-08T15:00:00+00:00"
#     },
#     "agentid": 51108,
#     "campaignid": 297986
# }
# print( postToBatchDialer(jsondata,URL) )
#print( postSearchFilter("active") )
