import {test} from 'node:test';
import assert from 'node:assert/strict';
import {validEmail,validPassword,validOtp,authMessage} from '../src/auth/validation.ts';
test('account form validation',()=>{assert.equal(validEmail('trainer@example.com'),true);assert.equal(validEmail('foo'),false);assert.equal(validPassword('1234567'),false);assert.equal(validPassword('12345678'),true);assert.equal(validOtp('012345'),true);assert.equal(validOtp('12345'),false);assert.equal(validOtp('12345a'),false);});
test('auth errors do not leak server messages',()=>{assert.equal(authMessage({code:'otp_expired'}),'Код неверный или истёк. Запросите новый.');assert.equal(authMessage({message:'secret token raw'}),'Не удалось выполнить запрос. Проверьте данные или повторите позже.');});
