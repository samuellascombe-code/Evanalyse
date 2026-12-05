// Point d'entrée : charge l'extracteur (modules ES de l'extension) sur les pages vidéo YouTube et Twitch.
(async () => { try { (await import(chrome.runtime.getURL('src/main.js'))).boot(); } catch (e) { console.error('[EvAnalyse]', e); } })();
