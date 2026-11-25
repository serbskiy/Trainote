import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const browser=await chromium.launch({headless:true});
try{
 const page=await browser.newPage({viewport:{width:1280,height:900}});
 const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.goto('http://localhost:8081/',{waitUntil:'domcontentloaded',timeout:120000});
 await page.getByText('Рабочий день',{exact:true}).waitFor({timeout:120000});
 assert.equal(await page.evaluate(()=>globalThis.crossOriginIsolated),true,'SQLite WASM needs isolated origin');
 const skip=page.getByText('Пропустить',{exact:true});
 if(await skip.isVisible())await skip.click();
 await page.getByText('Подопечные',{exact:true}).first().click();
 await page.getByText('+ Добавить',{exact:true}).click();
 await page.getByPlaceholder('Иван Иванов').fill('CI тестовый клиент');
 await page.getByPlaceholder('+7 (999) 123-45-67').fill('+79990000001');
 await page.getByText('Создать',{exact:true}).click();
 await page.getByText('CI тестовый клиент',{exact:true}).waitFor({timeout:30000});
 await page.reload({waitUntil:'domcontentloaded'});
 await page.getByText('CI тестовый клиент',{exact:true}).waitFor({timeout:60000});
 assert.deepEqual(errors,[],'uncaught browser errors');
 console.log('Browser smoke passed: route, SQLite, client creation, persistence');
}finally{await browser.close();}
