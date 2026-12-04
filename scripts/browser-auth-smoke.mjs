// Synthetic auth transport; no real account, secret, server, or production data.
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const browser=await chromium.launch({headless:true});
const context=await browser.newContext({viewport:{width:1280,height:900}});
const page=await context.newPage();
const errors=[];let passwordUpdates=0;
page.on('pageerror',e=>errors.push(e.message));
page.on('console',m=>{if(m.text().includes('[Trainote SQLite]'))console.log(m.text());});
const a='10000000-0000-4000-8000-000000000001',b='10000000-0000-4000-8000-000000000002';
const origin='http://localhost:8081';
function session(id,email){
 const now=Math.floor(Date.now()/1000);
 const part=x=>Buffer.from(JSON.stringify(x)).toString('base64url');
 return {access_token:part({alg:'HS256',typ:'JWT'})+'.'+part({sub:id,role:'authenticated',aud:'authenticated',iat:now,exp:now+3600})+'.c3ludGhldGlj',refresh_token:'synthetic-'+id,token_type:'bearer',expires_in:3600,expires_at:now+3600,user:{id,aud:'authenticated',role:'authenticated',email,app_metadata:{provider:'email',providers:['email']},user_metadata:{},created_at:'2026-01-01T00:00:00Z'}};
}
await context.route('http://127.0.0.1:54321/auth/v1/**',async route=>{
 const req=route.request(),url=new URL(req.url());
 const headers={'access-control-allow-origin':origin,'access-control-allow-headers':'*','access-control-allow-methods':'GET,POST,PUT,OPTIONS','content-type':'application/json'};
 if(req.method()==='OPTIONS')return route.fulfill({status:204,headers});
 if(url.pathname.endsWith('/token')&&url.searchParams.get('grant_type')==='password'){
  const {email}=req.postDataJSON();
  return route.fulfill({status:200,headers,json:session(email==='a@example.test'?a:b,email)});
 }
 if(url.pathname.endsWith('/recover'))return route.fulfill({status:200,headers,json:{}});
 if(url.pathname.endsWith('/verify')){const data=req.postDataJSON();if(data.type!=='recovery'||data.token!=='123456'||data.email!=='a@example.test')return route.fulfill({status:400,headers,json:{code:'otp_expired',message:'Invalid synthetic code'}});return route.fulfill({status:200,headers,json:session(a,data.email)});}
 if(url.pathname.endsWith('/user')&&req.method()==='PUT'){passwordUpdates++;assert.equal(req.postDataJSON().password,'synthetic-new-password');return route.fulfill({status:200,headers,json:session(a,'a@example.test').user});}
 if(url.pathname.endsWith('/logout'))return route.fulfill({status:204,headers});
 return route.fulfill({status:400,headers,json:{message:'Unexpected mock auth request'}});
});
async function login(email){
 await page.getByPlaceholder('trainer@example.com').fill(email);
 await page.getByLabel('Пароль',{exact:true}).fill('synthetic-password');
 await page.getByText('Войти',{exact:true}).click();
 await page.getByText('Открыть планер',{exact:true}).click();
 await page.getByText('Рабочий день',{exact:true}).waitFor();
 const skip=page.getByText('Пропустить',{exact:true});
 await skip.waitFor({timeout:4000}).then(()=>skip.click()).catch(()=>{});
 await page.goto(origin+'/clients',{waitUntil:'domcontentloaded'});
 await page.getByText('+ Добавить',{exact:true}).waitFor();
 await page.getByText('Подопечных пока нет',{exact:true}).or(page.getByText('CI Account A',{exact:true})).waitFor();
}
async function logout(){
 await page.goto(origin+'/account');
 await page.getByText('Выйти из аккаунта',{exact:true}).click();
 await page.getByText('Смена рабочего пространства',{exact:true}).waitFor();
 await page.reload();
 await page.getByPlaceholder('trainer@example.com').waitFor();
}
try{
 await page.goto(origin);
 await login('a@example.test');
 await page.getByText('+ Добавить',{exact:true}).click();
 await page.getByPlaceholder('Иван Иванов').fill('CI Account A');
 await page.getByText('Офлайн',{exact:true}).click();
 await page.getByText('Создать',{exact:true}).click();
 await page.getByText('CI Account A',{exact:true}).waitFor();
 await page.reload();
 await page.getByText('CI Account A',{exact:true}).waitFor();
 await logout();
 await login('b@example.test');
 await page.getByText('Подопечных пока нет',{exact:true}).waitFor();
 assert.equal(await page.getByText('CI Account A',{exact:true}).count(),0);
 await logout();
 await page.getByText('Забыли пароль?',{exact:true}).click();
 await page.getByPlaceholder('trainer@example.com').fill('a@example.test');
 await page.getByText('Отправить код',{exact:true}).click();
 await page.getByLabel('Код из письма',{exact:true}).fill('123456');
 await page.getByText('Подтвердить код',{exact:true}).click();
 await page.getByLabel('Новый пароль',{exact:true}).fill('synthetic-new-password');
 await page.getByLabel('Повторите пароль',{exact:true}).fill('different-password');
 await page.getByText('Сохранить пароль',{exact:true}).click();
 await page.getByText('Пароли не совпадают.',{exact:true}).waitFor();
 assert.equal(passwordUpdates,0);
 await page.getByLabel('Повторите пароль',{exact:true}).fill('synthetic-new-password');
 await page.getByText('Сохранить пароль',{exact:true}).click();
 await page.getByText('Пароль изменён.',{exact:true}).waitFor();
 assert.equal(passwordUpdates,1);
 await page.getByText('Открыть планер',{exact:true}).click();
 await page.goto(origin+'/clients',{waitUntil:'domcontentloaded'});
 await page.getByText('CI Account A',{exact:true}).waitFor();
 assert.deepEqual(errors,[]);
 console.log('Authenticated workspace browser smoke passed');
}finally{await browser.close();}
