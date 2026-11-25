export const validEmail=(s:string)=>/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s.trim())&&s.trim().length<=254;
export const validPassword=(s:string)=>s.length>=8&&s.length<=72;
export const validOtp=(s:string)=>/^\d{6}$/.test(s);
export function authMessage(e:unknown){
 const x=e as {code?:string;message?:string}|null;
 switch(x?.code){
 case 'invalid_credentials':return 'Неверная почта или пароль.';
 case 'email_not_confirmed':return 'Подтвердите электронную почту.';
 case 'otp_expired':return 'Код неверный или истёк. Запросите новый.';
 case 'over_email_send_rate_limit':case 'over_request_rate_limit':return 'Слишком много запросов. Повторите позже.';
 case 'weak_password':return 'Пароль недостаточно надёжный.';
 case 'user_already_exists':return 'Аккаунт уже существует. Войдите или восстановите пароль.';
 default:return /network|fetch|timeout|connection|abort/i.test(x?.message??'')?'Нет связи с сервером. Проверьте подключение.':'Не удалось выполнить запрос. Проверьте данные или повторите позже.';
 }
}
