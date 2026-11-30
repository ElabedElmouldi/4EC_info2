// datasets.js — Jeux de données pédagogiques pour 4ème Économie et Gestion
window.DATASETS = {
  ventes: {
    nom: "Ventes commerciales (ventes.csv)",
    fichier: "ventes.csv",
    description: "Ventes d'équipements informatiques et mobilier dans différentes régions de Tunisie.",
    colonnes: ["Id", "Produit", "Categorie", "Region", "Quantite", "PrixUnitaire"],
    types: { Id: "int64", Produit: "object", Categorie: "object", Region: "object", Quantite: "int64", PrixUnitaire: "int64" },
    lignes: [
      { Id: 1, Produit: "Imprimante", Categorie: "Informatique", Region: "Sousse", Quantite: 3, PrixUnitaire: 380 },
      { Id: 2, Produit: "Chaise", Categorie: "Mobilier", Region: "Tunis", Quantite: 1, PrixUnitaire: 150 },
      { Id: 3, Produit: "Armoire", Categorie: "Mobilier", Region: "Sousse", Quantite: 5, PrixUnitaire: 560 },
      { Id: 4, Produit: "Ordinateur", Categorie: "Informatique", Region: "Sfax", Quantite: 2, PrixUnitaire: 1250 },
      { Id: 5, Produit: "Bureau", Categorie: "Mobilier", Region: "Tunis", Quantite: 4, PrixUnitaire: 420 },
      { Id: 6, Produit: "Scanner", Categorie: "Informatique", Region: "Nabeul", Quantite: 2, PrixUnitaire: 290 },
      { Id: 7, Produit: "Clavier", Categorie: "Informatique", Region: "Sfax", Quantite: 10, PrixUnitaire: 45 },
      { Id: 8, Produit: "Souris", Categorie: "Informatique", Region: "Sousse", Quantite: 15, PrixUnitaire: 25 },
      { Id: 9, Produit: "Ecran 24\"", Categorie: "Informatique", Region: "Tunis", Quantite: 4, PrixUnitaire: 350 },
      { Id: 10, Produit: "Table réunion", Categorie: "Mobilier", Region: "Bizerte", Quantite: 2, PrixUnitaire: 680 },
      { Id: 11, Produit: "Disque SSD", Categorie: "Informatique", Region: "Tunis", Quantite: 6, PrixUnitaire: 180 },
      { Id: 12, Produit: "Onduleur", Categorie: "Informatique", Region: "Sfax", Quantite: 3, PrixUnitaire: 210 }
    ]
  },
  eleves: {
    nom: "Résultats des élèves (eleves.csv)",
    fichier: "eleves.csv",
    description: "Notes obtenues par des élèves de 4ème Économie & Gestion au bac blanc.",
    colonnes: ["Id", "Nom", "Section", "NoteEco", "NoteGestion", "NoteInfo"],
    types: { Id: "int64", Nom: "object", Section: "object", NoteEco: "float64", NoteGestion: "float64", NoteInfo: "float64" },
    lignes: [
      { Id: 1, Nom: "Yassine", Section: "Economie", NoteEco: 14.5, NoteGestion: 15.0, NoteInfo: 17.0 },
      { Id: 2, Nom: "Mariem", Section: "Gestion", NoteEco: 12.0, NoteGestion: 13.5, NoteInfo: 15.0 },
      { Id: 3, Nom: "Ahmed", Section: "Economie", NoteEco: 8.5, NoteGestion: 10.0, NoteInfo: 12.0 },
      { Id: 4, Nom: "Sarah", Section: "Economie", NoteEco: 16.0, NoteGestion: 17.5, NoteInfo: 19.0 },
      { Id: 5, Nom: "Karim", Section: "Gestion", NoteEco: 11.0, NoteGestion: 12.0, NoteInfo: 14.0 },
      { Id: 6, Nom: "Nour", Section: "Gestion", NoteEco: 15.5, NoteGestion: 14.0, NoteInfo: 16.5 },
      { Id: 7, Nom: "Omar", Section: "Economie", NoteEco: 9.0, NoteGestion: 8.5, NoteInfo: 11.0 },
      { Id: 8, Nom: "Salma", Section: "Gestion", NoteEco: 17.0, NoteGestion: 18.0, NoteInfo: 18.5 },
      { Id: 9, Nom: "Bilel", Section: "Economie", NoteEco: 13.0, NoteGestion: 11.5, NoteInfo: 14.0 },
      { Id: 10, Nom: "Eya", Section: "Gestion", NoteEco: 10.5, NoteGestion: 12.0, NoteInfo: 13.0 }
    ]
  },
  salaires: {
    nom: "Masse salariale (salaires.csv)",
    fichier: "salaires.csv",
    description: "Salaires et primes des employés d'une entreprise commerciale.",
    colonnes: ["Matricule", "Nom", "Departement", "Anciennete", "SalaireBase", "Prime"],
    types: { Matricule: "int64", Nom: "object", Departement: "object", Anciennete: "int64", SalaireBase: "int64", Prime: "int64" },
    lignes: [
      { Matricule: 101, Nom: "Ben Ali", Departement: "Ventes", Anciennete: 5, SalaireBase: 1200, Prime: 250 },
      { Matricule: 102, Nom: "Trabelsi", Departement: "Comptabilite", Anciennete: 8, SalaireBase: 1650, Prime: 150 },
      { Matricule: 103, Nom: "Gharbi", Departement: "Ventes", Anciennete: 2, SalaireBase: 950, Prime: 100 },
      { Matricule: 104, Nom: "Mansour", Departement: "RH", Anciennete: 10, SalaireBase: 1800, Prime: 200 },
      { Matricule: 105, Nom: "Dridi", Departement: "Informatique", Anciennete: 4, SalaireBase: 1400, Prime: 300 },
      { Matricule: 106, Nom: "Jaziri", Departement: "Comptabilite", Anciennete: 3, SalaireBase: 1100, Prime: 120 },
      { Matricule: 107, Nom: "Ayari", Departement: "Ventes", Anciennete: 7, SalaireBase: 1500, Prime: 220 },
      { Matricule: 108, Nom: "Mejri", Departement: "RH", Anciennete: 1, SalaireBase: 900, Prime: 80 }
    ]
  },
  nettoyage: {
    nom: "Données brutes à nettoyer (donnees_brutes.csv)",
    fichier: "donnees_brutes.csv",
    description: "Jeu de données contenant des valeurs manquantes (NaN) et des lignes en doublon.",
    colonnes: ["Id", "Client", "Ville", "Montant", "Remise"],
    types: { Id: "int64", Client: "object", Ville: "object", Montant: "float64", Remise: "float64" },
    lignes: [
      { Id: 1, Client: "Société Alpha", Ville: "Tunis", Montant: 1200, Remise: 50 },
      { Id: 2, Client: "Commerce Bêta", Ville: "Sousse", Montant: null, Remise: 20 },
      { Id: 3, Client: "Magasin Gamma", Ville: null, Montant: 850, Remise: 0 },
      { Id: 1, Client: "Société Alpha", Ville: "Tunis", Montant: 1200, Remise: 50 }, // Doublon parfait
      { Id: 4, Client: "ETS Delta", Ville: "Sfax", Montant: 2100, Remise: 100 },
      { Id: 5, Client: "Boutique Epsilon", Ville: "Nabeul", Montant: 450, Remise: null },
      { Id: 6, Client: "Atlas Distribution", Ville: "Tunis", Montant: 3200, Remise: 150 },
      { Id: 4, Client: "ETS Delta", Ville: "Sfax", Montant: 2100, Remise: 100 }  // Doublon
    ]
  }
};
