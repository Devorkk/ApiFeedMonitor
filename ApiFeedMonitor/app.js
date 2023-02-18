const fetch = (...args) => import('node-fetch').then(({default: fetch}) => fetch(...args));
const http = require('http');
const { JSDOM } = require('jsdom');
const system = require('fs')

const REMOVE_MARKDOWN = string => string.replace(/[\*_~`>\\]/g, '\\$&').replace(/[\n]/g, '\\n').replace(/[\r]/g, '\\r').replace(/[\t]/g, '\\t'); // Avoid Markdown (*, _, ~, >)

const FORMAT_ENTITIES = (string) => {
  const isVisible = string.trim() === '' ? 'Unnamed' : string;
  const document = new JSDOM(`<html><body>${isVisible}</body></html>`).window.document;
  return decodeURIComponent(encodeURIComponent(document.body.textContent));
}

function FORMAT_IMAGE(URL) {
  const defaultLinks = ['d12755047758464d8115cdfcf3c2a1f6', '0e4459cad3d74a21b1db0ab5654c8e58', 'd12755047758464d8115cdfcf3c2a1f6', '98ebac5ea0e042ca8521363a2756b2fb', '8b28b5efb0b24dedab68092914ed056b', '560098edf9d946f7a365e1ff7ebd62d9', '31de51b2344b4f599bdd1b4fe2752647', '42238de716a446938dc7e9f732db71a2', '7eee4cab3fed4b86b70f1400055d3276', '8ba6e8c66fe64f07ac8c7fd92571bbc9', 'f681cb4afc9344e9ad18578501792b8e', '65cd3a3fb6274ddeb322e3dce5336502', '9dbd95fccf3349a6a4d4c6999a99a358', 'fc2aeb396744467abb0daa722b24d768', '7619a517cdb8433fb54dedecc3efc09b', '538168d7a8eb4a86b65a573b8a0ee511', '71cb75544bae4f218210c640ac349108', '9ae82e1ec96043b2bb65837a84f0637a', '4ad3748a3c8d4464856cb29b91b0c14d', '14848111-8879-4b85-b294-d3480deb5165', '9995d208-9996-4230-80ee-46cac638bfda']
  // skip default links

  let [lastPart] = URL.split('_').slice(-1).map(part => part.split('.')[0]);
  let firstPart = URL.replace(`_${lastPart}`, '').replace('.jpg', '.png');
  let result = 'https:' + URL;

  if (URL.includes('avatar_images')) {
    result = 'https:' + firstPart;
  } else if (defaultLinks.some(str => URL.includes(str))) {
    return result;
  } else {
    if (!URL.includes('placeholder')) result = 'https:' + firstPart;
    if (URL.includes('cache')) result = result.replace('cache', 'images');
  }
  return result;
}

const GET_DATE = DATE => new Date(DATE).toLocaleDateString('en-GB', {
    timeZoneName: 'short',
    weekday: 'short',
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: 'numeric',
    second: 'numeric'
})

const SEND_FETCH = (URL, CONTENT) => {
  fetch(URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(CONTENT)
  })
}

const CONFIG = {
  NAME: 'API Monitor (WWW)',
  SERVER: 'https://www.kogama.com', // 'https://kogama.com.br' OR 'https://friends.kogama.com'
  COLOR: 5800703, // decimal color
  AVATAR: 'https://play-lh.googleusercontent.com/Oq0WGvSCr_I2c0TWNPSjYv_VjMOjhbEQoH6gwRXnR1Pn6jz2VRn6TpzrTuLIJ5pnkPBR',
  POST: 'https://discord.com/api/webhooks/1074379021774749746/F4NqMthYkLoCXDLWTeuSq2AhPCz-2vcEyaGG1or6yElFfUf06pfE4A1xIV3YFcq_hWcd',
  WALL_POST: 'https://discord.com/api/webhooks/1074003916255154267/gATbciw2Jmr1i9ybSShDL7yC6SYMjBjRYtQOLMYCgccISlaBItSIbXvTsdq02gBZ3--e',
  MARKETPLACE: 'https://discord.com/api/webhooks/1074005006493171753/GpDz2GlgASf5l9LPw4IAdTgQ_cJ14TOE2sdZ_Ou9_xgT64VuwXjWbIfalu34Lo84lgt4',
  BADGES: 'https://discord.com/api/webhooks/1074388182768029727/sosCom-tNwTpdhX9kC479BPvxWQUkeqFGeFnGGK7tHEByH1ZJguOoYllsJwe6w9cnk1m',
  GAMES: 'https://discord.com/api/webhooks/1075369973700108348/_R3nUqLKsOc32MOSxiGRcmwVDQ6sJDl0pRzzo-4pGt7gHo_ht2kSbT_6XuRjH7YyNOIu',
  USERNAME_URL: 'https://discord.com/api/webhooks/1074739182548811786/qei9BLyd7Gm15lMerxv2DJT8RxmyH0S_ESxB1Anu0Up7E80pdBOL6QzE6mxgRPioiu-3',
}

var LAST_ID;

async function GET_LAST_ID() {
  system.promises.readFile('last_id.txt', 'utf8').then(data => LAST_ID = Number(data))

  while (true) {
    let API = `${CONFIG.SERVER}/api/feed/0/${LAST_ID}/`;

    let response = await fetch(API);
    if (response.ok) {
      let json = await response.json();
      if (json) {
        HANDLE_DATA(json.data);
        API = `${CONFIG.SERVER}/api/feed/0/${LAST_ID++}/`;
        system.promises.writeFile('last_id.txt', LAST_ID.toString(), 'utf8');
      }
    } else {
      await new Promise(resolve => setTimeout(resolve, 1000));
    }
  }
}

GET_LAST_ID()

function SEND_POST(data) {
    const { profile_username: name, profile_id: id, created, _data } = data;
    const { status_message: message } = JSON.parse(_data);
    const { large: profile_image } = data.profile_images;
  
    const embed = {
      title: REMOVE_MARKDOWN(name),
      description: LAST_ID,
      url: `${CONFIG.SERVER}/profile/${id}/`,
      color: CONFIG.COLOR,
      author: { name: '#' + Math.abs(29760166 - LAST_ID).toLocaleString() },
      fields: [{ name: 'Has posted:', value: FORMAT_ENTITIES(message) }],
      footer: { text: GET_DATE(created) },
      thumbnail: { url: FORMAT_IMAGE(profile_image) },
    };
  
    const payload = {
      avatar_url: CONFIG.AVATAR,
      content: null,
      embeds: [embed],
      username: CONFIG.NAME,
      allowedMentions: { parse: [] }
    };
  
    SEND_FETCH(CONFIG.POST, payload);
  }
  
  function SEND_WALL_POST(data) {
    const { profile_username: name, profile_id: id, created, other_profile_id: other_id, other_username: other_name, _data } = data;
    const { status_message: message } = JSON.parse(_data);
    const { large: profile_image } = data.profile_images;
  
    const embed = {
      title: REMOVE_MARKDOWN(name),
      description: LAST_ID,
      url: `${CONFIG.SERVER}/profile/${id}/`,
      color: CONFIG.COLOR,
      author: { name: '#' + Math.abs(29760166 - LAST_ID).toLocaleString() },
      fields: [
        { name: 'Has wall-posted:', value: '\n' },
        { name: 'From:', value: `[${REMOVE_MARKDOWN(name)}](${CONFIG.SERVER}/profile/${id}/)` },
        { name: 'To:', value: `[${REMOVE_MARKDOWN(other_name)}](${CONFIG.SERVER}/profile/${other_id}/)` },
        { name: 'Message:', value: FORMAT_ENTITIES(message) }
      ],
      footer: { text: GET_DATE(created) },
      thumbnail: { url: FORMAT_IMAGE(profile_image) }
    };
  
    const payload = {
      avatar_url: CONFIG.AVATAR,
      content: null,
      embeds: [embed],
      username: CONFIG.NAME,
      allowedMentions: { parse: [] }
    }
  
    SEND_FETCH(CONFIG.WALL_POST, payload);
  }
  
  function SEND_BADGE(data) {
    const { profile_username: name, profile_id: id, created } = data;
    const { large: badge_image } = data.badge_images;
    const { badge_name } = data;
  
    const embed = {
      title: REMOVE_MARKDOWN(name),
      description: LAST_ID,
      url: `${CONFIG.SERVER}/profile/${id}/`,
      color: CONFIG.COLOR,
      author: { name: '#' + Math.abs(29760166 - LAST_ID).toLocaleString() },
      fields: [{ name: 'Earned a badge:', value: badge_name }],
      footer: { text: GET_DATE(created) },
      thumbnail: { url: FORMAT_IMAGE(badge_image) }
    };
  
    const payload = {
      avatar_url: CONFIG.AVATAR,
      content: null,
      embeds: [embed],
      username: CONFIG.NAME,
      allowedMentions: { parse: [] }
    };
  
    SEND_FETCH(CONFIG.BADGES, payload);
  }
  
  function SEND_SHOP(data) {
    const { profile_username: name, profile_id: id, created, gold } = data;
    const { creditor_profile_id: creator_id, creditor_username: creator_name, product_name: product_name, product_id: product_id } = JSON.parse(data._data);
    const { large: avatar_image } = data.avatar_images;
  
    const embed = {
      title: REMOVE_MARKDOWN(name),
      description: LAST_ID,
      url: `${CONFIG.SERVER}/profile/${id}/`,
      color: CONFIG.COLOR,
      author: { name: '#' + Math.abs(29760166 - LAST_ID).toLocaleString() },
      fields: [
        { name: 'Has purchased an avatar:', value: '\n' },
        { name: 'Creator:', value: `[${REMOVE_MARKDOWN(creator_name)}](${CONFIG.SERVER}/profile/${creator_id}/)` },
        { name: 'Product:', value: `[${FORMAT_ENTITIES(product_name)}](${CONFIG.SERVER}/marketplace/avatar/${product_id}/)` },
      ],
      footer: { text: GET_DATE(created) },
      image: { url: FORMAT_IMAGE(avatar_image) }
    };
  
    const payload = {
      avatar_url: CONFIG.AVATAR,
      content: null,
      embeds: [embed],
      username: CONFIG.NAME,
      allowedMentions: { parse: [] }
    };
  
    SEND_FETCH(CONFIG.MARKETPLACE, payload);
  }
  
  function SEND_GAME(data) {
    const { profile_id: id, profile_username: name, planet_name, planet_id, created, planet_images, profile_images } = data;
    const { large: planet_image } = planet_images;
    const { large: profile_image } = profile_images;
  
    const embed = {
      title: REMOVE_MARKDOWN(name),
      description: LAST_ID,
      url: `${CONFIG.SERVER}/profile/${id}/`,
      color: CONFIG.COLOR,
      author: { name: '#' + Math.abs(29760166 - LAST_ID).toLocaleString() },
      fields: [{ name: 'Has published a game:', value: `[${FORMAT_ENTITIES(planet_name)}](${CONFIG.SERVER}/games/play/${planet_id}/)` }],
      footer: { text: GET_DATE(created) },
      image: { url: FORMAT_IMAGE(planet_image) },
      thumbnail: { url: FORMAT_IMAGE(profile_image) }
    };
  
    const payload = {
      avatar_url: CONFIG.AVATAR,
      content: null,
      embeds: [embed],
      username: CONFIG.NAME,
      allowedMentions: { parse: [] }
    };
  
    SEND_FETCH(CONFIG.GAMES, payload);
  }
  

  function SEND_USERNAME(data) {
    const { profile_username: name, profile_id: id, created } = data;
    const { username_new: new_name, username_old: old_name } = JSON.parse(data._data);
    const { large: profile_image } = data.profile_images;
  
    const payload = {
      avatar_url: CONFIG.AVATAR,
      content: null,
      embeds: [
        {
          title: REMOVE_MARKDOWN(name),
          description: LAST_ID,
          url: `${CONFIG.SERVER}/profile/${id}/`,
          color: CONFIG.COLOR,
          author: { name: '#' + Math.abs(29760166 - LAST_ID).toLocaleString() },
          fields: [
            { name: 'Name has been changed:', value: '\n' },
            { name: 'Old:', value: FORMAT_ENTITIES(old_name) },
            { name: 'New:', value: FORMAT_ENTITIES(new_name) },
          ],
          footer: { text: GET_DATE(created) },
          thumbnail: { url: FORMAT_IMAGE(profile_image) }
        },
      ],
      username: CONFIG.NAME,
      allowedMentions: { parse: [] }
    };
  
    SEND_FETCH(CONFIG.USERNAME_URL, payload);
  }
  

function HANDLE_DATA(data) {
  switch (data.feed_type) {
    case 'status_updated':
      SEND_POST(data);
      break;
    case 'wall_post':
      SEND_WALL_POST(data)
      break;
    case 'game_published':
      SEND_GAME(data);
      break;
    case 'marketplace_buy':
      SEND_SHOP(data)
      break;
    case 'badge_earned':
      SEND_BADGE(data);
      break;
    case 'username_updated':
      SEND_USERNAME(data);
      break;
  }
}

http.createServer((_, res) => res.end('Alive')).listen(8080)
