/* Bound Apps Script. Configure Script Properties; no credentials or private emails here. */
var REG_HEADERS = ['id','createdAt','name','phone','email','workshop','preferredContact','message','status','note','contactLog','confirmedAt','updatedAt'];
// Owner clarified that this form registers the separate F2 class, not the three workshops.
var REG_CLASSES = {F2: 'Lớp F2'};
// Columns N-P of DangKy, used only by the workshop form. A-M stay unchanged.
var REG_EXTRA = ['intent','amount','paidClaimedAt'];
var REG_WORKSHOP_HEADERS = ['code','title','schedule','price','capacity','open','description'];
var REG_LOCATION = 'location'; // cột H, tùy chọn
var REG_BANK_KEYS = ['bank_name','bank_account','bank_holder'];
// Lớn hơn 12000 chỉ dành cho yêu cầu 'paid' kèm ảnh bill.
var REG_BODY_MAX = 1500000;
var REG_INTENTS = {consult: 'Tư vấn', register: 'Đăng ký ngay'};

function doGet(e) {
  if (e && e.parameter && e.parameter.view === 'workshops') return regReply_(regPublicWorkshops_());
  if (!e || !e.parameter || e.parameter.view !== 'f2-seats') return regReply_({ok:true});
  var capacity = Number(e.parameter.capacity);
  if (!Number.isSafeInteger(capacity) || capacity < 1 || capacity > 100000) return regReply_({ok:false});
  try {
    var sheetId = PropertiesService.getScriptProperties().getProperty('SPREADSHEET_ID');
    var sheet = SpreadsheetApp.openById(sheetId).getSheetByName('DangKy');
    if (!sheet) return regReply_({ok:false});
    regCheckHeader_(sheet);
    var count = sheet.getLastRow();
    var rows = count > 1 ? sheet.getRange(2,3,count-1,7).getValues() : [];
    var confirmed = rows.filter(function(row) {
      var name = String(row[0]).trim();
      return name && name.indexOf('[KIỂM TRA HỆ THỐNG]') !== 0 &&
        row[3] === 'F2' && row[6] === 'confirmed';
    }).length;
    return regReply_({ok:true,remaining:Math.max(0,capacity-confirmed)});
  } catch (_) {
    return regReply_({ok:false});
  }
}
function doPost(e) {
  try {
    if (!e || !e.postData || typeof e.postData.contents !== 'string' || e.postData.contents.length > REG_BODY_MAX) return regReply_({ok:false,error:'invalid_request'});
    var data; try { data=JSON.parse(e.postData.contents); } catch (_) { return regReply_({ok:false,error:'invalid_json'}); }
    if (!data || typeof data!=='object' || Array.isArray(data)) return regReply_({ok:false,error:'invalid_request'});
    if (data.action!=='paid' && e.postData.contents.length>12000) return regReply_({ok:false,error:'invalid_request'});
    if (typeof data.website==='string' && data.website.trim()) return regReply_({ok:true});
    if (data.action==='paid') return regPaid_(data);
    var value=regValidate_(data);
    if (!value) return regReply_({ok:false,error:'invalid_fields'});
    var props=PropertiesService.getScriptProperties();
    var config={sheet:props.getProperty('SPREADSHEET_ID'),email:(props.getProperty('EMAIL_CHU_SITE')||'').trim(),app:(props.getProperty('APP_URL')||'').trim()};
    if (!config.sheet || !regEmail_(config.email) || config.app&&!/^https:\/\/[^\s]+$/.test(config.app)) return regReply_({ok:false,error:'not_configured'});
    var lock=LockService.getScriptLock(),record,result;
    lock.waitLock(20000);
    try {
      var spreadsheet=SpreadsheetApp.openById(config.sheet),workshop=null;
      if (value.intent) {
        workshop=regWorkshops_(spreadsheet).filter(function(w){return w.open&&w.code===value.workshop;})[0]||null;
        if (!workshop && !REG_CLASSES[value.workshop]) return regReply_({ok:false,error:'invalid_fields'});
      }
      var sheet=regSheet_(spreadsheet);
      if (value.intent) regExtraHeader_(sheet);
      var count=sheet.getLastRow(),rows=count>1?regRows_(sheet,count):[];
      var now=new Date(),max=Number(props.getProperty('LAST_REGISTRATION_ID')||0)||0,duplicate=-1;
      for(var i=0;i<rows.length;i++) {
        var match=/^DK(\d+)$/.exec(String(rows[i][0]));if(match)max=Math.max(max,Number(match[1]));
        var elapsed=now.getTime()-new Date(rows[i][1]).getTime();
        if (String(rows[i][3])===value.phone && regCell_(rows[i][5])===value.workshop && elapsed>=0 && elapsed<=600000) duplicate=i;
      }
      var stamp=regStamp_(now),amount=value.intent==='register'&&workshop&&workshop.price!==null?workshop.price:'';
      var title=workshop?workshop.title:REG_CLASSES[value.workshop];
      if (duplicate>=0) {
        record=value.intent?regMerge_(sheet,duplicate+2,rows[duplicate],value,amount,stamp):null;
        if (record) record.title=title;
        result={ok:true,duplicate:true};
      } else {
        var id='DK'+String(max+1).padStart(4,'0');
        record={id:id,createdAt:stamp,data:value,amount:amount,title:title};
        // A full workshop still keeps the request so nothing is lost; the owner is warned.
        record.full=!!(workshop&&value.intent==='register'&&regRemaining_(workshop,rows)===0);
        var next=count+1;if(next>sheet.getMaxRows())sheet.insertRowsAfter(sheet.getMaxRows(),1);
        // Format the whole phone column as text without rewriting any existing values.
        sheet.getRange(1,4,sheet.getMaxRows(),1).setNumberFormat('@');
        var row=[id,stamp,regText_(value.name),String(value.phone),regText_(value.email),regText_(value.workshop),value.preferredContact,regText_(value.message),'new','','','',''];
        if (value.intent) row=row.concat([value.intent,amount,'']);
        sheet.getRange(next,1,1,row.length).setValues([row]);
        SpreadsheetApp.flush();
        props.setProperty('LAST_REGISTRATION_ID',String(max+1));
        var phoneCell=sheet.getRange(next,4);
        if (typeof phoneCell.getValue()!=='string' || phoneCell.getValue()!==value.phone || phoneCell.getDisplayValue()!==value.phone) console.error('Registration phone text verification failed');
        result={ok:true,id:id};
      }
    } finally { lock.releaseLock(); }
    if (record) { try { regNotify_(config,record); } catch (_) { console.error('Registration notification email failed'); } }
    return regReply_(result);
  } catch (_) { console.error('Registration could not be processed'); return regReply_({ok:false,error:'processing_failed'}); }
}
// Same phone and workshop within ten minutes: never add a row, but never drop a new request either.
function regMerge_(sheet,rowNumber,old,value,amount,stamp) {
  var extra=sheet.getRange(rowNumber,14,1,3).getValues()[0];
  var upgrade=value.intent==='register'&&extra[0]!=='register';
  var oldMessage=regCell_(old[7]),added=!!value.message&&oldMessage.indexOf(value.message)<0;
  if (!upgrade&&!added) return null;
  var email=upgrade&&value.email?value.email:regCell_(old[4]);
  var message=added?(oldMessage?oldMessage+' | ':'')+value.message:oldMessage;
  var intent=upgrade?'register':extra[0];
  var total=upgrade?amount:extra[1];
  if (upgrade) {
    sheet.getRange(rowNumber,5).setValues([[regText_(email)]]);
    sheet.getRange(rowNumber,14,1,2).setValues([[intent,total]]);
  }
  if (added) sheet.getRange(rowNumber,8).setValues([[regText_(message)]]);
  sheet.getRange(rowNumber,13).setValues([[stamp]]);
  SpreadsheetApp.flush();
  var data={name:regCell_(old[2]),phone:value.phone,email:email,workshop:value.workshop,preferredContact:regCell_(old[6]),message:message,intent:intent};
  return {id:old[0],createdAt:stamp,data:data,amount:total};
}
// Customer says the transfer was made. The reply never reveals whether a registration exists.
function regPaid_(data) {
  var done=regReply_({ok:true});
  if (typeof data.phone!=='string'||typeof data.workshop!=='string') return done;
  var phone=regPhone_(data.phone),code=data.workshop.trim();
  if (!/^[0-9]{9,11}$/.test(phone)||!/^[A-Za-z0-9_-]{1,20}$/.test(code)) return done;
  // Phải có ảnh bill (JPEG base64): báo đã chuyển khoản sẽ giữ một chỗ.
  if (typeof data.bill!=='string'||!/^\/9j\/[A-Za-z0-9+\/]+={0,2}$/.test(data.bill)) return done;
  var props=PropertiesService.getScriptProperties();
  var config={sheet:props.getProperty('SPREADSHEET_ID'),email:(props.getProperty('EMAIL_CHU_SITE')||'').trim()};
  if (!config.sheet) return done;
  var lock=LockService.getScriptLock(),notice=null;
  lock.waitLock(20000);
  try {
    var sheet=SpreadsheetApp.openById(config.sheet).getSheetByName('DangKy');
    var count=sheet?sheet.getLastRow():0;
    if (count<2||sheet.getMaxColumns()<16) return done;
    regCheckHeader_(sheet);
    var extraHeader=sheet.getRange(1,14,1,3).getValues()[0];
    if (extraHeader.some(function(v,i){return v!==REG_EXTRA[i];})) return done;
    var rows=sheet.getRange(2,1,count-1,16).getValues(),now=new Date();
    for (var i=rows.length-1;i>=0;i--) {
      var row=rows[i],elapsed=now.getTime()-new Date(row[1]).getTime();
      // An upgraded consult row keeps its old createdAt, so updatedAt counts too.
      var updated=row[12]?now.getTime()-new Date(row[12]).getTime():NaN;
      if (String(row[3])!==phone||regCell_(row[5])!==code||row[13]!=='register') continue;
      if (!(elapsed>=0&&elapsed<=86400000||updated>=0&&updated<=86400000)) continue;
      if (!row[15]) {
        sheet.getRange(i+2,16).setValues([[regStamp_(now)]]);
        SpreadsheetApp.flush();
        notice={id:row[0],name:regCell_(row[2]),phone:phone,email:regCell_(row[4]),code:code,amount:row[14]};
      }
      break;
    }
  } finally { lock.releaseLock(); }
  if (notice&&regEmail_(config.email)) {
    try {
      MailApp.sendEmail({to:config.email,attachments:[Utilities.newBlob(Utilities.base64Decode(data.bill),'image/jpeg','bill-'+notice.id+'.jpg')],subject:'Khách báo đã chuyển khoản: '+notice.name.replace(/[\r\n]/g,' ')+' - '+notice.code,
        body:['ID: '+notice.id,'Họ tên: '+notice.name,'Số điện thoại: '+notice.phone,'Email: '+notice.email,'Số tiền: '+regMoney_(notice.amount),'Nội dung chuyển khoản: '+regTransferNote_(notice.name,notice.phone,notice.code),'Hãy kiểm tra tài khoản ngân hàng trước khi gửi thư xác nhận.'].join('\n')});
    } catch (_) { console.error('Payment notification email failed'); }
  }
  return done;
}
function regWorkshops_(spreadsheet) {
  var sheet=spreadsheet.getSheetByName('Workshop');
  if (!sheet||sheet.getLastRow()<2) return [];
  var range=sheet.getRange(1,1,sheet.getLastRow(),sheet.getMaxColumns()>7?8:7),values=range.getValues(),shown=range.getDisplayValues();
  if (REG_WORKSHOP_HEADERS.some(function(h,i){return String(values[0][i]).trim()!==h;})) throw new Error('Unexpected workshop headers');
  var hasLocation=String(values[0][7]).trim()===REG_LOCATION,seen={};
  return values.slice(1).map(function(row,n){
    var text=shown[n+1].map(function(v){return String(v).trim();});
    return {code:text[0],title:text[1]||text[0],schedule:text[2],price:regNumber_(row[3]),capacity:regNumber_(row[4]),open:text[5].toLowerCase()==='yes',description:text[6],location:hasLocation?text[7]:''};
  }).filter(function(w){
    if (!/^[A-Za-z0-9_-]{1,20}$/.test(w.code)||seen['$'+w.code]) return false;
    seen['$'+w.code]=true;return true;
  });
}
// Accepts 990000, "990.000", "990,000đ". Anything else is treated as not set.
function regNumber_(value) {
  if (typeof value==='number') return value>=0&&Number.isSafeInteger(value)?value:null;
  var text=String(value).replace(/\s|₫|đ|vnđ|vnd/gi,'');
  if (!/^(\d+|\d{1,3}(\.\d{3})+|\d{1,3}(,\d{3})+)$/.test(text)) return null;
  return Number(text.replace(/[.,]/g,''));
}
function regRemaining_(workshop,rows) {
  if (workshop.capacity===null) return null;
  // Một chỗ được giữ khi đã xác nhận, hoặc khách đăng ký đã gửi bill và chưa bị hủy.
  var taken=rows.filter(function(row){
    var name=String(row[2]).trim();
    return name&&name.indexOf('[KIỂM TRA HỆ THỐNG]')!==0&&regCell_(row[5])===workshop.code&&
      (row[8]==='confirmed'||row[13]==='register'&&!!row[15]&&row[8]!=='cancelled');
  }).length;
  return Math.max(0,workshop.capacity-taken);
}
function regRows_(sheet,count) {
  return sheet.getRange(2,1,count-1,Math.min(16,sheet.getMaxColumns())).getValues();
}
function regBank_(spreadsheet) {
  var sheet=spreadsheet.getSheetByName('CaiDat');
  if (!sheet||sheet.getLastRow()<1) return null;
  var settings={};
  sheet.getRange(1,1,sheet.getLastRow(),2).getDisplayValues().forEach(function(row){settings['$'+String(row[0]).trim()]=String(row[1]).trim();});
  var bank={name:settings.$bank_name,account:settings.$bank_account,holder:settings.$bank_holder};
  return bank.name&&bank.account&&bank.holder?bank:null;
}
function regPublicWorkshops_() {
  try {
    var spreadsheet=SpreadsheetApp.openById(PropertiesService.getScriptProperties().getProperty('SPREADSHEET_ID'));
    var open=regWorkshops_(spreadsheet).filter(function(w){return w.open;});
    var sheet=spreadsheet.getSheetByName('DangKy'),rows=[];
    if (open.length&&sheet&&sheet.getLastRow()>1) {
      regCheckHeader_(sheet);
      rows=regRows_(sheet,sheet.getLastRow());
    }
    return {ok:true,workshops:open.map(function(w){return {code:w.code,title:w.title,schedule:w.schedule,price:w.price,description:w.description,location:w.location,remaining:regRemaining_(w,rows)};}),bank:regBank_(spreadsheet)};
  } catch (_) { return {ok:false}; }
}
// Run by hand once from the Apps Script editor. Only fills what is missing.
function setupWorkshop() {
  var spreadsheet=SpreadsheetApp.openById(PropertiesService.getScriptProperties().getProperty('SPREADSHEET_ID'));
  var lock=LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var workshop=spreadsheet.getSheetByName('Workshop')||spreadsheet.insertSheet('Workshop');
    if (workshop.getLastRow()===0) workshop.getRange(1,1,1,7).setValues([REG_WORKSHOP_HEADERS]);
    regLocationHeader_(workshop);
    var settings=spreadsheet.getSheetByName('CaiDat')||spreadsheet.insertSheet('CaiDat');
    if (settings.getLastRow()===0) {
      settings.getRange(1,2,settings.getMaxRows(),1).setNumberFormat('@');
      settings.getRange(1,1,3,1).setValues(REG_BANK_KEYS.map(function(k){return [k];}));
    }
    regExtraHeader_(regSheet_(spreadsheet));
  } finally { lock.releaseLock(); }
}
// Adds the H header only when the whole column is still empty.
function regLocationHeader_(sheet) {
  if (sheet.getMaxColumns()<8) sheet.insertColumnsAfter(sheet.getMaxColumns(),8-sheet.getMaxColumns());
  var column=sheet.getRange(1,8,Math.max(1,sheet.getLastRow()),1).getValues();
  if (column.every(function(row){return row[0]==='';})) sheet.getRange(1,8).setValues([[REG_LOCATION]]);
}
// Must match transferNote() in dangky-workshop.html.
function regTransferNote_(name,phone,code) {
  return [name,phone,code].join(' - ').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[đĐ]/g,'D').replace(/\s+/g,' ').toUpperCase();
}
function regValidate_(data) {
  var out={},keys=['name','phone','email','workshop','preferredContact','message','website','intent'];
  for(var i=0;i<keys.length;i++){var k=keys[i];if(data[k]!==undefined&&typeof data[k]!=='string')return null;out[k]=(data[k]||'').trim();}
  out.phone=regPhone_(out.phone);
  if(!out.name||out.name.length>100||!/^[0-9]{9,11}$/.test(out.phone))return null;
  if(out.email.length>254||out.email&&!regEmail_(out.email)||out.message.length>1000)return null;
  if(out.intent){
    if(!Object.prototype.hasOwnProperty.call(REG_INTENTS,out.intent)||!/^[A-Za-z0-9_-]{1,20}$/.test(out.workshop))return null;
    if(out.intent==='register'&&!out.email)return null;
  } else if(!Object.prototype.hasOwnProperty.call(REG_CLASSES,out.workshop))return null;
  out.preferredContact=out.preferredContact||'zalo';
  if(['zalo','phone','email'].indexOf(out.preferredContact)<0)return null;
  return out;
}
function regPhone_(value){return String(value).trim().replace(/[\s()+.\-\u2010-\u2015]/g,'');}
// Undo the quote added by regText_ (Sheets drops it itself; this keeps both cases equal).
function regCell_(value){return String(value).replace(/^'(?=[=+\-@])/,'');}
function regStamp_(date){return Utilities.formatDate(date,'Asia/Ho_Chi_Minh',"yyyy-MM-dd'T'HH:mm:ss")+'+07:00';}
function regMoney_(value){return typeof value==='number'?String(value).replace(/\B(?=(\d{3})+(?!\d))/g,'.')+'đ':'(chưa đặt)';}
function regExtraHeader_(sheet) {
  if (sheet.getMaxColumns()<16) sheet.insertColumnsAfter(sheet.getMaxColumns(),16-sheet.getMaxColumns());
  var range=sheet.getRange(1,14,1,3),header=range.getValues()[0];
  if (header.every(function(v){return v==='';})) range.setValues([REG_EXTRA]);
  else if (header.some(function(v,i){return v!==REG_EXTRA[i];})) throw new Error('Unexpected registration headers');
}
function regEmail_(value){return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);}
function regText_(value){return /^[=+\-@]/.test(value)?"'"+value:value;}
function regSheet_(spreadsheet) {
  var sheet=spreadsheet.getSheetByName('DangKy');if(!sheet)sheet=spreadsheet.insertSheet('DangKy');
  if(sheet.getLastRow()===0)sheet.getRange(1,1,1,13).setValues([REG_HEADERS]);
  regCheckHeader_(sheet);
  return sheet;
}
function regCheckHeader_(sheet) {
  var header=sheet.getRange(1,1,1,13).getValues()[0];
  if(header.some(function(v,i){return v!==REG_HEADERS[i];}))throw new Error('Unexpected registration headers');
}
function regNotify_(config,record) {
  var v=record.data,label=record.title,intent=REG_INTENTS[v.intent];
  var contact={zalo:'Zalo',phone:'Điện thoại',email:'Email'}[v.preferredContact];
  var link=config.app?config.app.split('#')[0].replace(/\/$/,'')+'#dang-ky/'+record.id:'https://docs.google.com/spreadsheets/d/'+encodeURIComponent(config.sheet)+'/edit';
  var body=['ID: '+record.id,'Họ tên: '+v.name,'Số điện thoại: '+v.phone,'Email: '+(v.email||'(không có)'),(intent?'Workshop: ':'Lớp: ')+label+' ('+v.workshop+')','Liên hệ qua: '+contact,'Lời nhắn: '+(v.message||'(không có)'),'Giờ đăng ký: '+record.createdAt,(config.app?'Mở trong app quản lý: ':'Mở Trang tính: ')+link].join('\n');
  if (intent) {
    var lines=['Yêu cầu: '+intent];
    if (v.intent==='register') lines.push('Số tiền: '+regMoney_(record.amount),'Nội dung chuyển khoản: '+regTransferNote_(v.name,v.phone,v.workshop));
    if (record.full) lines.push('LƯU Ý: workshop đã đủ chỗ, cần liên hệ khách.');
    body=lines.join('\n')+'\n'+body;
  }
  var subject=(intent||'Đăng ký mới')+': '+v.name+' - '+label+(record.full?' (hết chỗ)':'');
  MailApp.sendEmail({to:config.email,subject:subject.replace(/[\r\n]+/g,' '),body:body});
}
function regReply_(data){return ContentService.createTextOutput(JSON.stringify(data)).setMimeType(ContentService.MimeType.JSON);}
