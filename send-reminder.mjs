// Run by .github/workflows/reminders.yml. Sends one reminder to the phone.
import webpush from 'web-push';
const S={
 '0730':['മടി പിടിച്ച് കിടക്കാതെ എഴുന്നേൽക്ക്! ഭാരം നോക്ക്.','ഉറങ്ങിയാൽ ഭാരം കുറയില്ല! എഴുന്നേറ്റ് ആപ്പ് തുറക്ക്.','ഇന്നും നാളെ തുടങ്ങാം എന്നാണോ? ഇപ്പോൾ തുടങ്ങ്!'],
 '1100':['വെള്ളം കുടിക്കാനും ഞാൻ പറയണോ? ഒരു ഗ്ലാസ് കുടിക്ക്!','ചായ വെള്ളമല്ല! ഒരു ഗ്ലാസ് വെള്ളം കുടിക്ക്.','ഫോൺ നോക്കിയത് മതി! പോയി വെള്ളം കുടിക്ക്.'],
 '1300':['ചോറ് മല പോലെ കൂട്ടണ്ട! ആദ്യം തോരൻ.','രണ്ടാമത് ചോറ് ചോദിക്കരുത്! ഒരു കപ്പ് മതി.','കഴിച്ചത് ആപ്പിൽ എഴുത്. മറന്നുപോയി എന്ന് പറയണ്ട!'],
 '1630':['പഴംപൊരി തൊട്ടുപോകരുത്! വെള്ളവും കടലയും മതി.','ചായക്കടയിലേക്ക് നോക്കണ്ട! കടല കഴിക്ക്.','പരിപ്പുവട നിന്റെ കൂട്ടുകാരനല്ല! വെള്ളം കുടിക്ക്.'],
 '1830':['ഒഴികഴിവ് മതി! ചെരിപ്പിട്ട് 10 മിനിറ്റ് നടക്ക്.','സോഫയിൽ നിന്ന് എഴുന്നേൽക്ക്! 10 മിനിറ്റ് നടക്ക്.','വാക്ക് കൊടുത്തത് മറന്നോ? ഇറങ്ങി നടക്ക്!'],
 '2100':['ഒളിച്ചുകളി വേണ്ട! ഇന്നത്തെ സത്യം ആപ്പിൽ എഴുത്.','കള്ളം പറയണ്ട! ഇന്നത്തെ കണക്ക് ആപ്പിൽ എഴുത്.','ഉറങ്ങും മുമ്പ് ആപ്പ് തുറക്ക്! ഒരു മിനിറ്റ് മതി.']
};
// Short titles, because iPhone cuts long ones. The full line goes in the body.
const TITLE={'0730':'എഴുന്നേൽക്ക്!','1100':'വെള്ളം കുടിക്ക്!','1300':'ചോറ് കുറയ്ക്ക്!','1630':'പലഹാരം വേണ്ട!','1830':'നടക്കാൻ ഇറങ്ങ്!','2100':'കണക്ക് എഴുത്!'};
// UTC schedule in the workflow -> local slot (UTC+4)
const CRON={'23 3 * * *':'0730','53 6 * * *':'1100','53 8 * * *':'1300','23 12 * * *':'1630','23 14 * * *':'1830','53 16 * * *':'2100'};
const now=new Date(),cron=process.env.SCHEDULE;
let slot='1100';
if(cron){
  slot=CRON[cron];if(!slot) throw Error('Unknown schedule: '+cron);
  const [m,h]=cron.split(' ').map(Number),late=(now.getUTCHours()*60+now.getUTCMinutes()-h*60-m+1440)%1440;
  if(late>100){console.log(`GitHub started this ${late} minutes late, so it was skipped.`);process.exit(0);}
}
if(!process.env.PUSH_CONFIG){
  if(cron){console.log('PUSH_CONFIG secret is not set yet. Nothing sent.');process.exit(0);}
  throw Error('PUSH_CONFIG secret is missing. In the app: Settings, Reminders, Copy reminder code.');
}
let c;try{c=JSON.parse(process.env.PUSH_CONFIG);}catch{throw Error('PUSH_CONFIG is not complete. Copy the code from the app again.');}
const list=S[slot],body=JSON.stringify({title:TITLE[slot],body:list[Math.floor(now/864e5)%list.length],tag:'daily-'+slot});
const options={TTL:3600,urgency:'high',vapidDetails:{subject:'https://github.com',publicKey:c.pub,privateKey:c.key}};
if(process.env.DRY_RUN){const r=webpush.generateRequestDetails(c.sub,body,options);console.log('dry run ok',slot,r.body.length,'bytes');process.exit(0);}
try{const r=await webpush.sendNotification(c.sub,body,options);console.log('Sent',slot,r.statusCode);}
catch(e){                                   // never print the subscription itself
  console.error('Not sent. Status:',e.statusCode||e.code,String(e.body||'').slice(0,200));
  if([404,410].includes(e.statusCode)) console.error('The phone is no longer subscribed. Turn reminders on again in the app and replace the PUSH_CONFIG secret.');
  process.exit(1);
}
