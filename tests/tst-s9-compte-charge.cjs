// Test v413 : aucun compte de charge par défaut dans le formulaire d'achat (plus de 7071 pour un loyer).
const fs = require("fs");
const path = require("path");
const src = fs.readFileSync(path.join(__dirname, "..", "src", "24-achats.jsx"), "utf8");
let fails = 0;
const ok = (cond, msg) => { if (!cond) { fails++; console.log("ECHEC — " + msg); } else console.log("OK — " + msg); };
ok(!/account:\s*chargeAccounts\[0\]\?\.code/.test(src), "aucun compte de charge par défaut à l'ouverture du formulaire");
ok(!/account:\s*prev\.account\s*\|\|\s*chargeAccounts\[0\]/.test(src), "aucun compte de charge par défaut à l'ajout automatique");
ok(!/const effAccount = form\.account \|\| chargeAccounts\[0\]/.test(src), "effAccount sans repli sur le premier compte");
ok(/lines\?\.find\(\(l\) => l\.debit > 0\)\?\.account \|\| ""/.test(src), "modification d'achat : pas de repli sur le premier compte");
ok(/Choisissez le compte de charge/.test(src), "message bloquant si aucun compte de charge n'est choisi");
ok(/<option value="">— Choisir un compte de charge —<\/option>/.test(src), "option vide visible dans la liste des comptes de charge");
const gst = fs.readFileSync(path.join(__dirname, "..", "src", "32-gestion-ecrans.jsx"), "utf8");
ok(!/const effAcc = x\.account \|\| chargeAccounts\[0\]/.test(gst), "dépenses des métiers : pas de repli sur le premier compte");
ok(/const effAcc = x\.account \|\| "";/.test(gst), "dépenses des métiers : compte vide tant qu'il n'est pas choisi");
ok(!/unitCost: product\.costPrice/.test(src), "achat de marchandise : coût unitaire non pré-rempli avec le coût moyen");
ok(/String\(l\.unitCost \?\? ""\)\.trim\(\) === ""/.test(src), "achat de marchandise : coût unitaire vide refusé à l'enregistrement");
// Taxation : le changement du taux par défaut met à jour les articles qui suivaient l'ancien taux.
const ventes = fs.readFileSync(path.join(__dirname, "..", "src", "39-administration-module.jsx"), "utf8");
ok(/const ancienTaux = Number\(settings\.taxRate\);/.test(ventes) && /p\.tva\) === ancienTaux \? \{ \.\.\.p, tva: nouveauTaux \}/.test(ventes), "régime fiscal : les articles suivant le taux par défaut sont mis à jour à l'enregistrement");
// Solde négatif : avertissement avant sortie de banque (fonction partagée).
const calc = fs.readFileSync(path.join(__dirname, "..", "src", "11-calculs-comptables.jsx"), "utf8");
ok(/function confirmerSortieSoldeNegatif\(/.test(calc) && /@exports[^\n]*confirmerSortieSoldeNegatif/.test(calc), "avertissement de solde négatif déclaré et exporté");
ok(/confirmerSortieSoldeNegatif\(accounts, entries, compteOperation\("banque"\)/.test(src), "achats : avertissement avant règlement par banque");
const ie = fs.readFileSync(path.join(__dirname, "..", "src", "53-import-export.jsx"), "utf8");
ok((ie.match(/confirmerSortieSoldeNegatif\(accounts, entries/g) || []).length === 2, "import-export : avertissement sur frais et règlements par banque");
const cb = fs.readFileSync(path.join(__dirname, "..", "src", "21-caisse-et-banque.jsx"), "utf8");
ok(/form\.sens === "sortie" && !confirmerSortieSoldeNegatif\(accounts, entries, compteCode/.test(cb), "caisse et banque : avertissement avant décaissement");
ok(/\["caisse", `Caisse \(\$\{CPT_CAISSE\}\)`\]/.test(cb) && /\["banque", `Banque \(\$\{CPT_BANQUE\}\)`\]/.test(cb), "caisse et banque : onglets affichent le compte du plan en vigueur (101/1111 en PCN)");
ok(/label=\{`Solde banque \(\$\{CPT_BANQUE\}\)`\}/.test(cb), "caisse et banque : solde banque affiche le compte du plan en vigueur");
console.log(fails === 0 ? "fails=0 TOUT PASSE" : `fails=${fails}`);
// v416 — étape 1 : comptes de trésorerie et de sous-traitance BTP selon le plan en vigueur.
{
  const rd = (f) => fs.readFileSync(path.join(__dirname, "..", "src", f), "utf8");
  const sub = rd("63-btp.jsx"), c19 = rd("19-compta-module.jsx"), c12 = rd("12-application-principale.jsx");
  const c33 = rd("33-gestion-reprise-et-rapports.jsx"), c35 = rd("35-rapports-et-bilans.jsx"), c15 = rd("15-compta-devises.jsx");
  const sans = (t, re) => !re.test(t);
  let f2 = 0;
  const ok2 = (cond, msg) => { if (!cond) { f2++; console.log("ECHEC — " + msg); } else console.log("OK — " + msg); };
  ok2(/const BT_CLE_NATURE = \{ "601": "achats_materiaux_chantier", "611": "sous_traitance" \}/.test(sub), "BTP : clés logiques des natures matériaux et sous-traitance");
  ok2(/const compte = btCompteNature\(def\[2\]\)/.test(sub) && /Cette nature de dépense de chantier n'a pas de compte/.test(sub), "BTP : dépense posée avec le compte du plan en vigueur, sinon refusée");
  ok2(sans(c19, /account === "512"|account === "411"/), "mode de paiement (factures) : plus de 512/411 figés");
  ok2(sans(c12, /account !== "512" && l\.account !== "530"/), "trésorerie par jour (accueil) : plus de 512/530 figés");
  ok2(sans(c33, /account === "512"|account === "530"|account === "5112"/), "gestion reprise : plus de 512/530/5112 figés");
  ok2(sans(c35, /account === "530"|account === "512"/), "rapports : trésorerie sans 512/530 figés");
  ok2(sans(c15, /chg\.account === "530"/), "devises : libellé de sortie selon la caisse du plan en vigueur");
  console.log(f2 === 0 ? "fails(v416)=0 TOUT PASSE" : `fails(v416)=${f2}`);
  if (f2) process.exitCode = 1;
}
process.exit(process.exitCode || (fails ? 1 : 0));
