import warnings
import datetime
from reportlab.lib.pagesizes import letter
from reportlab.pdfgen import canvas
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
import os


warnings.filterwarnings("ignore", module="reportlab")
def group_words_by_char_limit(words, char_limit=60):
    groups = []
    current_group = ""

    for word in words:
        # Check if adding the next word would exceed the character limit
        if len(current_group) + len(word) + (1 if current_group else 0) > char_limit:
            groups.append(current_group)
            current_group = word
        else:
            # Add a space if the current group is not empty
            if current_group:
                current_group += " "
            current_group += word

    # Add the last group if it's not empty
    if current_group:
        groups.append(current_group)

    return groups
def create_pdf(filename, title, data, inits):
    
    if os.path.exists(filename):
        os.remove(filename)
        
    # Create a canvas object with the specified filename and page size
    c = canvas.Canvas(filename, pagesize=letter)
    width, height = letter
    marginx = 35
    marginy = 50

    # Set the title of the document
    c.setTitle(title)

    # Draw a border rectangle
    c.rect(marginx, marginy + 113, width - 2 * marginx, height - 2 * marginy - 116)
    
    # Centered TITLE header
    c.setFont("Helvetica-Bold", 22)
    text_width = c.stringWidth(title, "Helvetica-Bold", 22)
    c.drawString((width - text_width) / 2, height - marginy - 38, title)

    
    
    c.line(46, 686, 568, 686 )
    
    
    
    # Record number
    c.setFont("Times-Roman", 12)
    textItem   = f'PICK ID: {data["USID"]}'
    text_width = c.stringWidth(textItem, "Times-Roman", 12)
    c.drawString(46, 665, textItem)
    # Team Number
    c.setFont("Times-Roman", 14)
    textItem   = f'{data["TeamID"]}'
    text_width = c.stringWidth(textItem, "Times-Roman", 14)
    c.drawString(310-(text_width/2), 665, textItem)
    # County
    textItem   = f'County: {data["County"]}'
    text_width = c.stringWidth(textItem, "Times-Roman", 14)
    c.drawString(500-(text_width/2), 665, textItem)

    
    
    c.line(46, 654, 568, 654 )
    
    
    
    
    # Name & Address
    c.setFont("Times-Roman", 12)
    textItem   = f'{data["TR"]} {data["FN"]} {data["LN"]}'
    text_width = c.stringWidth(textItem, "Times-Roman", 12)
    c.drawString(46, 634, textItem)

    textItem   = f'{data["Address1"]}'
    text_width = c.stringWidth(textItem, "Times-Roman", 12)
    c.drawString(46, 617, textItem)

    textItem   = f'{data["CI"]}, {data["ST"]} {data["ZP"]}'
    text_width = c.stringWidth(textItem, "Times-Roman", 12)
    c.drawString(46, 602, textItem)



    # HP, CP, BP Phones & EM email
    c.setFont("Helvetica-Bold", 12)
    textItem   = 'HP: '
    text_width = c.stringWidth(textItem, "Helvetica-Bold", 12)
    c.drawString(46, 570, textItem)

    c.setFont("Helvetica", 12)
    textItem   = f'{data["HP"]}'
    text_width = c.stringWidth(textItem, "Helvetica", 12)
    c.drawString(70, 570, textItem)
    
    c.setFont("Helvetica-Bold", 12)
    textItem   = 'CP: '
    text_width = c.stringWidth(textItem, "Helvetica-Bold", 12)
    c.drawString(46, 553, textItem)

    c.setFont("Helvetica", 12)
    textItem   = f'{data["CP"]}'
    text_width = c.stringWidth(textItem, "Helvetica", 12)
    c.drawString(70, 553, textItem)

    c.setFont("Helvetica-Bold", 12)
    textItem   = 'BP: '
    text_width = c.stringWidth(textItem, "Helvetica-Bold", 12)
    c.drawString(46, 536, textItem)

    c.setFont("Helvetica", 12)
    textItem   = f'{data["BP"]}'
    text_width = c.stringWidth(textItem, "Helvetica", 12)
    c.drawString(70, 536, textItem)

    c.setFont("Helvetica-Bold", 12)
    textItem   = 'EM: '
    text_width = c.stringWidth(textItem, "Helvetica-Bold", 12)
    c.drawString(46, 518, textItem)

    c.setFont("Helvetica", 12)
    textItem   = f'{data["email"]}'
    text_width = c.stringWidth(textItem, "Helvetica", 12)
    c.drawString(70, 518, textItem)

    
    
    c.line(46, 504, 568, 504)

    
    
    c.setFont("Helvetica-Bold", 12)
    textItem   = 'DP Info: '
    text_width = c.stringWidth(textItem, "Helvetica-Bold", 12)
    c.drawString(46, 489, textItem)

    c.setFont("Helvetica", 12)
    textItem   = f'{data["DPInfo"]}'
    text_width = c.stringWidth(textItem, "Helvetica", 12)
    c.drawString(96, 489, textItem)

    c.setFont("Helvetica-Bold", 12)
    textItem   = 'VisitDate: '
    text_width = c.stringWidth(textItem, "Helvetica-Bold", 12)
    c.drawString(46, 472, textItem)

    c.setFont("Helvetica", 12)
    textItem   = f'{data["thisvisitdate"]}'
    text_width = c.stringWidth(textItem, "Helvetica", 12)
    c.drawString(105, 472, textItem)

    c.setFont("Helvetica-Bold", 12)
    textItem   = '@ '
    text_width = c.stringWidth(textItem, "Helvetica-Bold", 12)
    c.drawString(270, 472, textItem)

    c.setFont("Helvetica", 12)
    textItem   = f'{data["thisvisittime"]}'
    text_width = c.stringWidth(textItem, "Helvetica", 12)
    c.drawString(286, 472, textItem)

    textItem   = "Hold:"
    text_width = c.stringWidth(textItem, "Helvetica", 12)
    c.drawString(528, 486, textItem)

    c.roundRect(558, 485, 10, 10, 2)
    
    # Draw a check mark using the Unicode character
    if(data['OnHold'] == '1'):
        check_mark = u'\u2714'  # Unicode for check mark
        c.drawString(560, 487, f"{check_mark}")

    c.setFont("Helvetica", 12)
    textItem   = "Spanish:"
    text_width = c.stringWidth(textItem, "Helvetica", 12)
    c.drawString(508, 466, textItem)

    c.roundRect(558, 465, 10, 10, 2)

    # Draw a check mark using the Unicode character
    if(data['Spanish'] == '1'):
        c.setFont("Helvetica", 12)
        check_mark = u'\u2714'  # Unicode for check mark
        c.drawString(560, 467, f"{check_mark}")



    c.line(46, 456, 568, 456)



    c.setFont("Helvetica-Bold", 12)
    textItem    = 'Notes: '
    text_width  = c.stringWidth(textItem, "Helvetica-Bold", 12)
    c.drawString(46, 440, textItem)

    c.setFont("Times-Roman", 8)
    rez            = {'1':"Unresolved", '2':"Resolved  ", '3':"Info Only  "}
    tabSpace       = '     ' # 4 spaces
    maxcharline    = 110
    maxNotelines   = 16      # Note area lines
    height         = 430
    if "NNotes" in data:       
        for count in range(0, len(data["NNotes"])):
            Obj        = data["NNotes"][count]
            dtime      = Obj["note_datetime"]
            inits      = Obj["note_inits"]
            index      = Obj["note_rez"]
            ntype      = rez[index]
            notes      = group_words_by_char_limit( (Obj["note_body"].strip().replace(',',' ').replace('\n', ' ').replace('\r','').split(' ')), maxcharline )
            stdLinePre = f'{dtime}\t{inits}\t{ntype}\t'.replace('\t', tabSpace)
            textItem   = stdLinePre + notes[0]

            c.setFont("Times-Roman", 8)
            c.drawString(49, height, textItem)
            height -= 12
            
            if( len(notes) > 1 ):
                index = 1
                while index < len(notes):
                    formatted_line = notes[index].replace('\t', '    ')
                    text_width = c.stringWidth(textItem, "Times-Roman", 8) # assign font type/size
                    c.drawString(148 + len(dtime), height, formatted_line)
                    height -= 12  # Move to the next line
                    count  += 1
                    if count == maxNotelines: break
                    index += 1
                    
            if count == maxNotelines: break
        
    c.line(46, 200, 568, 200)
    

    c.setFont("Helvetica-Bold", 12)
    textItem  = f'Printed By: {inits}'
    text_width = c.stringWidth(textItem, "Helvetica-Bold", 12)
    c.drawString(46, 180, textItem)

    textItem   = datetime.datetime.now().strftime("%d-%m-%Y")
    text_width = c.stringWidth(textItem, "Helvetica-Bold", 12)
    c.drawString(488, 180, textItem)

    # Draw a footer
    c.setFont("Helvetica", 10)
    footer_text = "Memo Footer: Confidential"
    footer_width = c.stringWidth(footer_text, "Helvetica", 10)
    c.drawString((width - footer_width) / 2, marginy + 20, footer_text)

    # Save the PDF document
    c.save()


