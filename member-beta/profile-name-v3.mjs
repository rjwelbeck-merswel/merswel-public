// Canonical public member display-name policy candidate. Identity and handle are unchanged.
// A profile is complete only with a nonempty name; SQL separately allows NULL before setup.
export const PROFILE_NAME_MAX=256;
const DISALLOWED=/[<>\p{Cc}]/u;
const UNPAIRED_SURROGATE=/[\uD800-\uDFFF]/u;
export const PROFILE_NAME_ERROR='Use 1–256 Unicode characters for your display name, without control characters or angle brackets.';
export function normalizeProfileDisplayName(value){
 if(typeof value!=='string'||DISALLOWED.test(value)||UNPAIRED_SURROGATE.test(value))
  throw Error(PROFILE_NAME_ERROR);
 // Retain established UI boundary whitespace trim. Never normalize spelling,
 // remove combining marks, truncate, convert to initials, or change handle.
 const text=value.trim();
 let count=0;
 for(const character of text){if(++count>PROFILE_NAME_MAX)throw Error(PROFILE_NAME_ERROR);}
 if(count===0)throw Error(PROFILE_NAME_ERROR);
 return text;
}
export function setProfileDisplayNameValidity(input){
 try{normalizeProfileDisplayName(input.value);input.setCustomValidity('');return true;}
 catch{input.setCustomValidity(input.value?PROFILE_NAME_ERROR:'Enter your display name.');return false;}
}
export function renderProfileWelcome(title,displayName){
 // Render the complete verified name as text; isolate script direction from
 // the English greeting. No shortening here (only a logo may abbreviate).
 const doc=title.ownerDocument,bdi=doc.createElement('bdi');
 bdi.dir='auto';bdi.textContent=String(displayName??'');
 title.replaceChildren(doc.createTextNode('Welcome, '),bdi,doc.createTextNode('.'));
}
