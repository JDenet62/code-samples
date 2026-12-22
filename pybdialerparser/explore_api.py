import datetime
import BatchDialerAPI as api

print('=========> Campaign List <=========')
ActiveCampaignIDs = api.getCampaignLists()
for CampaignIDs in ActiveCampaignIDs:
    print(CampaignIDs)
    
print('==========> User List <============')
ActiveUsers       = api.getAgentList()
#for User in ActiveUsers:
#    print(User)
    
print('=========> Calling List <==========')
ActiveCallListIDs = api.getCallerLists()
for CallList in ActiveCallListIDs:
    print(CallList)
    
        
#*********** Main Program starts here ************
#currDate    = '2025-04-08T00:00:00-05:00' # Manual Date for debugging

# todays date
# currDate    = datetime.datetime.now().strftime("%Y-%m-%d") + 'T00:00:00-05:00'

# for CampaignIDs in ActiveCampaignIDs:
    
#     # process todays records for this Campaign
#     numberRecds = api.processCampaignRecords(campaignID=CampaignIDs['id'], currDate=currDate, quiet=False)
    
#     # if there were records today then show there disposition stats
#     if(numberRecds > 0):
#         api.displayDispositionBreakdown(CampaignIDs['id'])
       
print( api.getCampaignLists(rawData=True) )