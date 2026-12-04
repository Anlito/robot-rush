'use strict';

const os = require('node:os');

// Configuration du serveur : variables d'environnement (réglées dans Coolify).
function lireConfigServeur() {
  const h = hebergement();
  return {
    port: Number(process.env.PORT) || 3000,
    motDePasse: process.env.ADMIN_PASSWORD || null,
    adressePublique: (process.env.PUBLIC_URL || h.adresse || '').replace(/\/$/, '') || null,
    hebergement: h.nom,
  };
}

/**
 * Hébergement en ligne reconnu grâce aux variables qu'il fournit lui-même :
 * nom, adresse publique, et dossier de données permanent (volume) s'il y en a un.
 */
function hebergement(e = process.env) {
  if (e.COOLIFY_URL || e.COOLIFY_FQDN || e.COOLIFY_RESOURCE_UUID) {
    // Coolify (serveur personnel) : COOLIFY_URL peut contenir plusieurs adresses séparées par des virgules ;
    // COOLIFY_FQDN donne seulement le nom de domaine. On prend la première, en HTTPS si rien n'est précisé.
    const premiere = String(e.COOLIFY_URL || e.COOLIFY_FQDN || '').split(',')[0].trim();
    const adresse = premiere ? (/^https?:\/\//.test(premiere) ? premiere : `https://${premiere}`) : null;
    return { nom: 'Coolify', adresse, volume: null };
  }
  return { nom: null, adresse: null, volume: null };
}

// Cartes réseau virtuelles (machines virtuelles, WSL, VPN…) : jamais l'adresse à donner aux élèves.
const VIRTUELLES = /virtual|vmware|vbox|hyper-v|vethernet|wsl|docker|loopback|tailscale|zerotier|hamachi|vpn|tap|tun/i;

function rangAdresse(ip) {
  if (/^192\.168\./.test(ip)) return 0;
  if (/^10\./.test(ip)) return 1;
  if (/^172\.(1[6-9]|2\d|3[01])\./.test(ip)) return 2;
  if (/^169\.254\./.test(ip)) return 9; // adresse automatique : pas de vrai réseau
  return 5;
}

/** Adresses IPv4 du PC, la plus probable pour les élèves en premier. */
function adressesLocales() {
  const liste = [];
  for (const [nom, adresses] of Object.entries(os.networkInterfaces())) {
    for (const a of adresses || []) {
      if (a.family !== 'IPv4' && a.family !== 4) continue;
      if (a.internal) continue;
      liste.push({ ip: a.address, carte: nom, virtuelle: VIRTUELLES.test(nom) });
    }
  }
  return liste.sort((x, y) => (x.virtuelle - y.virtuelle) || (rangAdresse(x.ip) - rangAdresse(y.ip)));
}

/** Démarre le serveur HTTP ; si le port est pris, essaie les 10 suivants. */
function ecouter(serveur, portSouhaite) {
  return new Promise((resolve, reject) => {
    let port = portSouhaite;
    const essayer = () => {
      serveur.once('error', (e) => {
        if (e.code === 'EADDRINUSE' && port < portSouhaite + 10) {
          console.log(`Le port ${port} est déjà utilisé, essai du port ${port + 1}…`);
          port++;
          essayer();
        } else if (e.code === 'EADDRINUSE') {
          reject(new Error(`Les ports ${portSouhaite} à ${port} sont tous occupés. Fermez l'autre programme ou choisissez un autre port.`));
        } else if (e.code === 'EACCES') {
          reject(new Error(`Port ${port} refusé : choisissez un port au-dessus de 1024 (variable PORT).`));
        } else {
          reject(e);
        }
      });
      // 0.0.0.0 : accessible depuis les autres ordinateurs du réseau, pas seulement depuis ce PC.
      serveur.listen(port, '0.0.0.0', () => resolve(port));
    };
    essayer();
  });
}

module.exports = { lireConfigServeur, hebergement, adressesLocales, ecouter };
