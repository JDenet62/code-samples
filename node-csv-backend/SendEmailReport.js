
'use strict'
const nodemailer  = require('nodemailer');

require('dotenv').config();
console.log(`${process.env.MAIL_USER}`);

let transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.MAIL_USER,
    pass: process.env.MAIL_PASS
  }
});
  
const mailOptions = {
    from: process.env.MAIL_USER,
    to: process.env.MAIL_TO,
    subject: '***Map BackEnd Operational Report',
    text: "",
    attachments: [
      {   // stream as an attachment
        filename: 'BackEndLogReport.txt',
        path: './src/js/BackEndLogReport.txt',
      },
      {
        filename: 'Error.log',
        path: './src/js/error.log',
      }
    ]
};

function SendEmailReport(message = 'This Report was generated from the Backend Map Records Creator!') {
    mailOptions.text = message;
    return transporter.sendMail(mailOptions, function(error, info) {
        if (error) {
          console.log(error);
        } else {
          console.log('Email sent: ' + info.response);
        }
    });
}

// SendEmailReport("This is a test").then(res=>res);
exports.SendEmailReport = SendEmailReport;