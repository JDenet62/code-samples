import requests
import json

#=========================================================================================
# Function to remove files from a directory list of files 
# that have already been processed.
#=========================================================================================
def sendJSONtoPHP(jsondata, URL, type=0):
    headers = { "Content-Type":"application/json", "Accept":"application/json" } 
    r = requests.post(URL, json=jsondata, headers=headers)
    dataRay = []
    # print(f'Reply StatusCode = {r.status_code}')
    if( type == 0 ):
        data = r.text
        # print(f"data = {str(data)}")
        if(data != None and data != [] and len(data) > 2 ):
            dataRay = (json.JSONDecoder().decode(r.text))['recd_upd']
            
    if (type == 1):
            dataRay = True if (r.status_code == 200) else False
            
    if (type == 2):
        headers = { "Accept":"application/json" } 
        r = requests.get(URL, headers=headers)
        dataRay = []
        data = r.text
        if(data != None and data != [] and len(data) > 2 ):
            dataRay = (json.JSONDecoder().decode(r.text))
            
    r.close()
    return dataRay
