const STATES_URL = './states.json';
const COUNTIES_URL = './counties.json';
const takenUsernames = ['admin','user','test','demo','ramo','shwayze'];

function populateStates(states) {
  const sel = document.getElementById('state');
  sel.innerHTML = '<option value="">-- Select State --</option>';
  states.forEach(s=>{
    const opt = document.createElement('option');
    opt.value = s;
    opt.textContent = s;
    sel.appendChild(opt);
  });
}

function updateCounties(countiesMap, state) {
  const sel = document.getElementById('county');
  sel.innerHTML = '<option value="">-- Select County --</option>';
  if (!state || !countiesMap[state]) {
    const opt = document.createElement('option');
    opt.value = '';
    opt.textContent = 'No county list available';
    sel.appendChild(opt);
    return;
  }
  countiesMap[state].forEach(c=>{
    const opt = document.createElement('option');
    opt.value = c;
    opt.textContent = c;
    sel.appendChild(opt);
  });
}

async function lookupZip(zip) {
  const zipMsg = document.getElementById('zipMsg');
  const zipInfo = document.getElementById('zipInfo');
  const city = document.getElementById('city');
  const lat = document.getElementById('lat');
  const lon = document.getElementById('lon');
  zipMsg.textContent = '';
  zipInfo.textContent = '';
  city.value = ''; lat.value = ''; lon.value = '';
  if (!/^\d{5}(-\d{4})?$/.test(zip)) {
    zipMsg.textContent = '';
    return;
  }
  try {
    const res = await fetch('https://api.zippopotam.us/us/' + zip);
    if (!res.ok) {
      zipMsg.textContent = 'Zip code not found';
      return;
    }
    const data = await res.json();
    const place = data.places && data.places[0];
    if (place) {
      city.value = place['place name'] || '';
      lat.value = place['latitude'] || '';
      lon.value = place['longitude'] || '';
      zipInfo.textContent = `${place['place name']}, ${data['state abbreviation'] || data['state']}`;
    }
  } catch(err) {
    zipMsg.textContent = 'Zip code not found';
    console.error(err);
  }
}

function checkUsernameAvailability(val) {
  const help = document.getElementById('usernameHelp');
  if (!val) { help.textContent = ''; help.className = 'form-text'; return; }
  if (takenUsernames.includes(val.toLowerCase())) {
    help.textContent = 'Username is taken';
    help.className = 'form-text username-taken';
  } else {
    help.textContent = 'Username is available';
    help.className = 'form-text username-available';
  }
}

function suggestPassword() {
  const s = Array.from(crypto.getRandomValues(new Uint8Array(12))).map(n=>('abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%^&*()')[n%74]).join('');
  return s.slice(0,12);
}

document.addEventListener('DOMContentLoaded', async function(){
  const [stRes, ctRes] = await Promise.all([fetch(STATES_URL), fetch(COUNTIES_URL)]);
  const states = await stRes.json();
  const counties = await ctRes.json();
  populateStates(states);

  document.getElementById('state').addEventListener('change', e=>{
    updateCounties(counties, e.target.value);
  });

  const zipInput = document.getElementById('zip');
  zipInput.addEventListener('input', e=>{
    const v = e.target.value.trim();
    if (v.length === 5) lookupZip(v);
  });
  zipInput.addEventListener('blur', e=>{
    const v = e.target.value.trim();
    if (v.length >= 5) lookupZip(v);
  });

  document.getElementById('username').addEventListener('input', e=> checkUsernameAvailability(e.target.value.trim()));

  const pwd = document.getElementById('password');
  const pwdSuggest = document.getElementById('pwdSuggest');
  pwd.addEventListener('focus', ()=>{
    const s = suggestPassword();
    pwdSuggest.textContent = 'Suggested: ' + s;
  });
  document.getElementById('togglePwd').addEventListener('click', ()=>{
    const s = suggestPassword();
    pwdSuggest.textContent = 'Suggested: ' + s;
    navigator.clipboard?.writeText(s).catch(()=>{});
  });

  const retype = document.getElementById('retype');
  function validatePasswords() {
    const p = pwd.value || '';
    const r = retype.value || '';
    const msg = document.getElementById('pwdMsg');
    if (!p && !r) { msg.textContent = ''; return; }
    if (p !== r) {
      msg.textContent = 'Passwords do not match';
      msg.className = 'form-text text-danger';
    } else {
      msg.textContent = 'Passwords match';
      msg.className = 'form-text text-success';
    }
  }
  pwd.addEventListener('input', validatePasswords);
  retype.addEventListener('input', validatePasswords);

  document.getElementById('signupForm').addEventListener('submit', function(ev){
    ev.preventDefault();
    const errors = [];
    const username = document.getElementById('username').value.trim();
    const password = pwd.value || '';
    const re = retype.value || '';
    if (password.length < 6) errors.push('Password must have at least 6 characters');
    if (password !== re) errors.push('Passwords must match');
    const errDiv = document.getElementById('formErrors');
    if (errors.length) {
      errDiv.innerHTML = errors.map(e=>'<div>'+e+'</div>').join('');
      return;
    }
    localStorage.setItem('signed_username', username);
    try { takenUsernames.push(username.toLowerCase()); } catch(e){}
    window.location.href = 'welcome.html?u=' + encodeURIComponent(username);
  });

});
