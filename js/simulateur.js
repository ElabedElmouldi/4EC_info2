// simulateur.js — Contrôleur du simulateur interactif pandas et des défis
// Conçu pour 4EC_info2 (4ème Économie et Gestion)

(function () {
  let currentDatasetKey = "ventes";
  let baseDF = null;
  let activeDF = null;
  let historyOps = [];
  let currentGeneratedCode = "";
  let activeDefi = null;

  const DEFIS = [
    {
      id: "defi1",
      niveau: "n1",
      titre: "Défi 1 : Premières lignes",
      chapitre: "Chapitre 1 & 2",
      dataset: "ventes",
      description: "Afficher les 3 premières lignes du tableau des ventes.",
      attenduOp: "head",
      attenduVal: 3,
      verifier: (resDF) => resDF && resDF.rows.length === 3 && resDF.columns.includes("Produit")
    },
    {
      id: "defi2",
      niveau: "n1",
      titre: "Défi 2 : Dimensions du tableau",
      chapitre: "Chapitre 1 & 2",
      dataset: "ventes",
      description: "Connaître le nombre de lignes et de colonnes du DataFrame avec shape.",
      attenduOp: "shape",
      verifier: (resDF, extra) => extra && extra.isShape
    },
    {
      id: "defi3",
      niveau: "n1",
      titre: "Défi 3 : Sélection ciblée",
      chapitre: "Chapitre 3",
      dataset: "ventes",
      description: "Sélectionner uniquement les colonnes 'Produit' et 'PrixUnitaire'.",
      attenduOp: "select_multi",
      verifier: (resDF) => resDF && resDF.columns.length === 2 && resDF.columns.includes("Produit") && resDF.columns.includes("PrixUnitaire")
    },
    {
      id: "defi4",
      niveau: "n2",
      titre: "Défi 4 : Filtrer les articles chers",
      chapitre: "Chapitre 5",
      dataset: "ventes",
      description: "Filtrer les ventes dont le PrixUnitaire est strictement supérieur à 300 DT.",
      attenduOp: "filter_cond",
      verifier: (resDF) => resDF && resDF.rows.length === 6 && resDF.rows.every(r => Number(r.PrixUnitaire) > 300)
    },
    {
      id: "defi5",
      niveau: "n2",
      titre: "Défi 5 : Calculer la quantité totale",
      chapitre: "Chapitre 5",
      dataset: "ventes",
      description: "Calculer la somme totale des quantités vendues avec la fonction sum().",
      attenduOp: "stat_func",
      verifier: (resDF, extra) => extra && extra.statVal === 57
    },
    {
      id: "defi6",
      niveau: "n2",
      titre: "Défi 6 : Nettoyer les valeurs manquantes",
      chapitre: "Chapitre 4",
      dataset: "nettoyage",
      description: "Charger le jeu 'donnees_brutes.csv' et supprimer les lignes contenant des valeurs nulles avec dropna().",
      attenduOp: "dropna",
      verifier: (resDF) => resDF && resDF.rows.length === 5 && !resDF.rows.some(r => r.Montant === null || r.Ville === null || r.Remise === null)
    },
    {
      id: "defi7",
      niveau: "n2",
      titre: "Défi 7 : Éliminer les doublons",
      chapitre: "Chapitre 4",
      dataset: "nettoyage",
      description: "Supprimer les lignes redondantes du jeu avec drop_duplicates().",
      attenduOp: "drop_duplicates",
      verifier: (resDF) => resDF && resDF.rows.length === 6
    },
    {
      id: "defi8",
      niveau: "n3",
      titre: "Défi 8 : Groupement par région",
      chapitre: "Chapitre 5",
      dataset: "ventes",
      description: "Calculer la quantité totale vendue par Région avec groupby().",
      attenduOp: "groupby",
      verifier: (resDF) => resDF && resDF.columns.includes("Region") && resDF.columns.some(c => c.includes("Quantite_sum")) && resDF.rows.length === 5
    },
    {
      id: "defi9",
      niveau: "n3",
      titre: "Défi 9 : Visualisation graphique",
      chapitre: "Chapitre 6",
      dataset: "ventes",
      description: "Tracer un diagramme en barres des quantités vendues par région.",
      attenduOp: "plot_bar",
      verifier: (resDF, extra) => extra && extra.isPlot
    }
  ];

  document.addEventListener("DOMContentLoaded", function () {
    initOnglets();
    initSimulateur();
    initDefis();
    if (window.initThonny) {
      window.initThonny();
    }
  });

  // Gestion des onglets principaux (Simulateur / Thonny / Défis)
  function initOnglets() {
    const btns = document.querySelectorAll(".onglet-btn");
    const sections = {
      sim: document.getElementById("vue-simulateur"),
      thonny: document.getElementById("vue-thonny"),
      defis: document.getElementById("vue-defis")
    };

    btns.forEach((btn) => {
      btn.addEventListener("click", () => {
        const vue = btn.getAttribute("data-vue");
        btns.forEach((b) => b.classList.remove("actif"));
        btn.classList.add("actif");

        Object.keys(sections).forEach((k) => {
          if (sections[k]) {
            sections[k].style.display = (k === vue) ? "block" : "none";
          }
        });

        if (vue === "thonny" && window.thonnyInstance) {
          window.thonnyInstance.renderStep();
        }
      });
    });

    // Passerelle directe vers Thonny depuis le simulateur
    const btnBridge = document.getElementById("btn-transfert-thonny");
    if (btnBridge) {
      btnBridge.addEventListener("click", () => {
        if (!currentGeneratedCode) {
          executer();
        }
        if (window.thonnyInstance) {
          window.thonnyInstance.setCustomCode(currentGeneratedCode, `${currentDatasetKey}_analyse.py`);
        }
        // Activer l'onglet Thonny
        const thonnyTabBtn = document.querySelector('.onglet-btn[data-vue="thonny"]');
        if (thonnyTabBtn) thonnyTabBtn.click();
      });
    }
  }

  // Initialisation du simulateur interactif
  function initSimulateur() {
    const selDataset = document.getElementById("sim-dataset");
    const selChapitre = document.getElementById("sim-chapitre");
    const selOperation = document.getElementById("sim-operation");

    // Remplir la liste des jeux de données
    if (selDataset && window.DATASETS) {
      selDataset.innerHTML = "";
      Object.keys(window.DATASETS).forEach((k) => {
        const ds = window.DATASETS[k];
        const opt = document.createElement("option");
        opt.value = k;
        opt.textContent = `${ds.nom} (${ds.lignes.length} lignes)`;
        selDataset.appendChild(opt);
      });
      selDataset.value = currentDatasetKey;
      selDataset.addEventListener("change", (e) => {
        chargerDataset(e.target.value);
      });
    }

    if (selChapitre) {
      selChapitre.addEventListener("change", () => {
        mettreAJourOperations();
      });
    }

    if (selOperation) {
      selOperation.addEventListener("change", () => {
        mettreAJourParametres();
      });
    }

    const btnExec = document.getElementById("sim-btn-exec");
    const btnGarder = document.getElementById("sim-btn-garder");
    const btnReinit = document.getElementById("sim-btn-reinit");
    const btnCopier = document.getElementById("sim-btn-copier");

    if (btnExec) btnExec.addEventListener("click", executer);
    if (btnGarder) btnGarder.addEventListener("click", garderResultat);
    if (btnReinit) btnReinit.addEventListener("click", reinitialiser);
    if (btnCopier) btnCopier.addEventListener("click", copierCode);

    chargerDataset(currentDatasetKey);
  }

  function chargerDataset(key) {
    if (!window.DATASETS || !window.DATASETS[key]) return;
    currentDatasetKey = key;
    const ds = window.DATASETS[key];
    baseDF = window.MiniPandas.fromDataset(ds);
    activeDF = baseDF.clone();
    historyOps = [];

    const descEl = document.getElementById("dataset-desc");
    if (descEl) {
      descEl.textContent = `${ds.description} — Dimensions : ${ds.lignes.length} lignes, ${ds.colonnes.length} colonnes.`;
    }

    mettreAJourOperations();
    mettreAJourHistorique();
    executer();
  }

  function mettreAJourOperations() {
    const selChap = document.getElementById("sim-chapitre");
    const selOp = document.getElementById("sim-operation");
    if (!selOp) return;

    const chap = selChap ? selChap.value : "tous";

    const operationsList = [
      // Chapitre 1 & 2
      { val: "head", label: "head(n) — Premières lignes", chap: "c1_2" },
      { val: "tail", label: "tail(n) — Dernières lignes", chap: "c1_2" },
      { val: "shape", label: "shape — Dimensions (lignes, colonnes)", chap: "c1_2" },
      { val: "columns", label: "columns — Noms des colonnes", chap: "c1_2" },
      { val: "dtypes", label: "dtypes — Types des colonnes", chap: "c1_2" },
      { val: "info", label: "info() — Informations globales", chap: "c1_2" },
      { val: "describe", label: "describe() — Statistiques descriptives", chap: "c1_2" },
      { val: "rename", label: "rename() — Renommer une colonne", chap: "c1_2" },
      { val: "drop_col", label: "drop(columns=[...]) — Supprimer une colonne", chap: "c1_2" },

      // Chapitre 3
      { val: "select_one", label: "df['colonne'] — Sélection d'une colonne", chap: "c3" },
      { val: "select_multi", label: "df[['col1', 'col2']] — Sélection de plusieurs colonnes", chap: "c3" },
      { val: "select_slice", label: "df[start:end] — Découpage par tranche", chap: "c3" },

      // Chapitre 4
      { val: "add_col", label: "df['nouvelle'] = ... — Colonne calculée", chap: "c4" },
      { val: "isna", label: "isna() — Détecter les valeurs manquantes", chap: "c4" },
      { val: "isna_sum", label: "isna().sum() — Nombre de NaN par colonne", chap: "c4" },
      { val: "dropna", label: "dropna() — Supprimer les lignes avec NaN", chap: "c4" },
      { val: "fillna", label: "fillna(valeur) — Remplacer les NaN", chap: "c4" },
      { val: "drop_duplicates", label: "drop_duplicates() — Éliminer les doublons", chap: "c4" },

      // Chapitre 5
      { val: "filter_cond", label: "df[df['col'] > val] — Filtre conditionnel simple", chap: "c5" },
      { val: "filter_compound", label: "df[(...) & (...)] — Filtre combiné (ET / OU)", chap: "c5" },
      { val: "filter_isin", label: "df[df['col'].isin([...])] — Appartenance", chap: "c5" },
      { val: "sort_values", label: "sort_values(by=...) — Trier les données", chap: "c5" },
      { val: "stat_func", label: "Statistiques : mean(), sum(), min(), max()...", chap: "c5" },
      { val: "groupby", label: "groupby() — Regroupement et agrégation", chap: "c5" },

      // Chapitre 6
      { val: "plot_bar", label: "plot(kind='bar') — Diagramme en barres", chap: "c6" },
      { val: "plot_line", label: "plot(kind='line') — Graphique en courbe", chap: "c6" },
      { val: "plot_pie", label: "plot(kind='pie') — Diagramme circulaire (secteurs)", chap: "c6" }
    ];

    selOp.innerHTML = "";
    operationsList.forEach((op) => {
      if (chap === "tous" || op.chap === chap) {
        const opt = document.createElement("option");
        opt.value = op.val;
        opt.textContent = op.label;
        selOp.appendChild(opt);
      }
    });

    mettreAJourParametres();
  }

  function mettreAJourParametres() {
    const selOp = document.getElementById("sim-operation");
    const container = document.getElementById("sim-params");
    if (!container || !selOp) return;

    const op = selOp.value;
    container.innerHTML = "";
    const cols = activeDF ? activeDF.columns : [];
    const numCols = activeDF ? cols.filter(c => activeDF.dtypes[c] === "int64" || activeDF.dtypes[c] === "float64") : [];

    if (op === "head" || op === "tail") {
      container.innerHTML = `
        <div class="champ-groupe">
          <label for="p-n">Nombre de lignes (n) :</label>
          <input type="number" id="p-n" class="champ-input" value="3" min="1" max="50">
        </div>`;
    } else if (op === "rename") {
      container.innerHTML = `
        <div class="champ-groupe">
          <label for="p-old-col">Colonne à renommer :</label>
          <select id="p-old-col" class="champ-select">${buildOptions(cols)}</select>
        </div>
        <div class="champ-groupe">
          <label for="p-new-col">Nouveau nom :</label>
          <input type="text" id="p-new-col" class="champ-input" value="NouveauNom">
        </div>`;
    } else if (op === "drop_col") {
      container.innerHTML = `
        <div class="champ-groupe">
          <label for="p-drop-col">Colonne à supprimer :</label>
          <select id="p-drop-col" class="champ-select">${buildOptions(cols)}</select>
        </div>`;
    } else if (op === "select_one") {
      container.innerHTML = `
        <div class="champ-groupe">
          <label for="p-col">Colonne à sélectionner :</label>
          <select id="p-col" class="champ-select">${buildOptions(cols)}</select>
        </div>`;
    } else if (op === "select_multi") {
      container.innerHTML = `
        <div class="champ-groupe">
          <label for="p-col1">Première colonne :</label>
          <select id="p-col1" class="champ-select">${buildOptions(cols, cols[0])}</select>
        </div>
        <div class="champ-groupe">
          <label for="p-col2">Deuxième colonne :</label>
          <select id="p-col2" class="champ-select">${buildOptions(cols, cols[1] || cols[0])}</select>
        </div>`;
    } else if (op === "select_slice") {
      container.innerHTML = `
        <div class="champ-groupe">
          <label for="p-slice-start">Début (index) :</label>
          <input type="number" id="p-slice-start" class="champ-input" value="0" min="0">
        </div>
        <div class="champ-groupe">
          <label for="p-slice-end">Fin (non inclus) :</label>
          <input type="number" id="p-slice-end" class="champ-input" value="4" min="1">
        </div>`;
    } else if (op === "add_col") {
      container.innerHTML = `
        <div class="champ-groupe">
          <label for="p-newcol-name">Nom de la nouvelle colonne :</label>
          <input type="text" id="p-newcol-name" class="champ-input" value="Total">
        </div>
        <div class="champ-groupe">
          <label>Formule :</label>
          <div style="display:flex;gap:6px;align-items:center;">
            <select id="p-op-col1" class="champ-select" style="flex:1;">${buildOptions(numCols.length ? numCols : cols)}</select>
            <select id="p-op-math" class="champ-select" style="width:60px;">
              <option value="*">×</option>
              <option value="+">+</option>
              <option value="-">−</option>
              <option value="/">÷</option>
            </select>
            <select id="p-op-col2" class="champ-select" style="flex:1;">${buildOptions(numCols.length > 1 ? numCols : cols, numCols[1] || cols[0])}</select>
          </div>
        </div>`;
    } else if (op === "fillna") {
      container.innerHTML = `
        <div class="champ-groupe">
          <label for="p-fill-val">Valeur de remplacement pour les NaN :</label>
          <input type="text" id="p-fill-val" class="champ-input" value="0">
        </div>`;
    } else if (op === "filter_cond") {
      container.innerHTML = `
        <div class="champ-groupe">
          <label for="p-f-col">Colonne :</label>
          <select id="p-f-col" class="champ-select">${buildOptions(cols)}</select>
        </div>
        <div style="display:flex;gap:8px;">
          <div class="champ-groupe" style="flex:1;">
            <label for="p-f-op">Opérateur :</label>
            <select id="p-f-op" class="champ-select">
              <option value=">">&gt; (strictement supérieur)</option>
              <option value=">=">&gt;= (supérieur ou égal)</option>
              <option value="<">&lt; (strictement inférieur)</option>
              <option value="<=">&lt;= (inférieur ou égal)</option>
              <option value="==">== (égal à)</option>
              <option value="!=">!= (différent de)</option>
              <option value="contains">contient le texte</option>
            </select>
          </div>
          <div class="champ-groupe" style="flex:1;">
            <label for="p-f-val">Valeur :</label>
            <input type="text" id="p-f-val" class="champ-input" value="300">
          </div>
        </div>`;
    } else if (op === "filter_compound") {
      container.innerHTML = `
        <div style="display:flex;gap:6px;align-items:center;margin-bottom:8px;">
          <select id="p-c1-col" class="champ-select">${buildOptions(cols)}</select>
          <select id="p-c1-op" class="champ-select" style="width:70px;">
            <option value=">">&gt;</option><option value="<">&lt;</option><option value="==">==</option>
          </select>
          <input type="text" id="p-c1-val" class="champ-input" value="50" style="width:80px;">
        </div>
        <div class="champ-groupe">
          <label for="p-logic-op">Liaison logique :</label>
          <select id="p-logic-op" class="champ-select">
            <option value="&">&amp; (ET logique — les deux conditions)</option>
            <option value="|">| (OU logique — au moins l'une)</option>
          </select>
        </div>
        <div style="display:flex;gap:6px;align-items:center;">
          <select id="p-c2-col" class="champ-select">${buildOptions(cols, cols[1] || cols[0])}</select>
          <select id="p-c2-op" class="champ-select" style="width:70px;">
            <option value="==">==</option><option value=">">&gt;</option><option value="<">&lt;</option>
          </select>
          <input type="text" id="p-c2-val" class="champ-input" value="Sousse" style="width:80px;">
        </div>`;
    } else if (op === "filter_isin") {
      container.innerHTML = `
        <div class="champ-groupe">
          <label for="p-isin-col">Colonne :</label>
          <select id="p-isin-col" class="champ-select">${buildOptions(cols)}</select>
        </div>
        <div class="champ-groupe">
          <label for="p-isin-vals">Valeurs autorisées (séparées par une virgule) :</label>
          <input type="text" id="p-isin-vals" class="champ-input" value="Tunis, Sousse">
        </div>`;
    } else if (op === "sort_values") {
      container.innerHTML = `
        <div class="champ-groupe">
          <label for="p-sort-col">Trier selon la colonne :</label>
          <select id="p-sort-col" class="champ-select">${buildOptions(cols)}</select>
        </div>
        <div class="champ-groupe">
          <label for="p-sort-asc">Ordre de tri :</label>
          <select id="p-sort-asc" class="champ-select">
            <option value="true">Croissant (ascending=True)</option>
            <option value="false">Décroissant (ascending=False)</option>
          </select>
        </div>`;
    } else if (op === "stat_func") {
      container.innerHTML = `
        <div class="champ-groupe">
          <label for="p-stat-col">Colonne numérique :</label>
          <select id="p-stat-col" class="champ-select">${buildOptions(numCols.length ? numCols : cols)}</select>
        </div>
        <div class="champ-groupe">
          <label for="p-stat-fn">Fonction statistique :</label>
          <select id="p-stat-fn" class="champ-select">
            <option value="sum">sum() — Somme</option>
            <option value="mean">mean() — Moyenne</option>
            <option value="min">min() — Minimum</option>
            <option value="max">max() — Maximum</option>
            <option value="count">count() — Effectif</option>
            <option value="median">median() — Médiane</option>
          </select>
        </div>`;
    } else if (op === "groupby") {
      container.innerHTML = `
        <div class="champ-groupe">
          <label for="p-grp-col">Grouper selon (axe qualitatif) :</label>
          <select id="p-grp-col" class="champ-select">${buildOptions(cols)}</select>
        </div>
        <div class="champ-groupe">
          <label for="p-grp-target">Colonne à agréger :</label>
          <select id="p-grp-target" class="champ-select">${buildOptions(numCols.length ? numCols : cols)}</select>
        </div>
        <div class="champ-groupe">
          <label for="p-grp-fn">Calcul d'agrégation :</label>
          <select id="p-grp-fn" class="champ-select">
            <option value="sum">sum() — Somme par groupe</option>
            <option value="mean">mean() — Moyenne par groupe</option>
            <option value="count">count() — Nombre d'occurrences</option>
            <option value="max">max() — Maximum par groupe</option>
            <option value="min">min() — Minimum par groupe</option>
          </select>
        </div>`;
    } else if (op.startsWith("plot_")) {
      const isPie = (op === "plot_pie");
      container.innerHTML = `
        <div class="champ-groupe">
          <label for="p-plot-x">${isPie ? "Labels / Catégorie :" : "Axe X (Catégorie / Région) :"}</label>
          <select id="p-plot-x" class="champ-select">${buildOptions(cols, "Region")}</select>
        </div>
        <div class="champ-groupe">
          <label for="p-plot-y">${isPie ? "Valeurs numériques :" : "Axe Y (Valeurs numériques) :"}</label>
          <select id="p-plot-y" class="champ-select">${buildOptions(numCols.length ? numCols : cols, "Quantite")}</select>
        </div>`;
    }
  }

  function buildOptions(arr, selectedVal) {
    if (!arr || arr.length === 0) return "<option value=''>Aucune colonne</option>";
    return arr.map(c => `<option value="${c}" ${c === selectedVal ? "selected" : ""}>${c}</option>`).join("");
  }

  // Exécution de l'opération choisie
  function executer() {
    if (!activeDF) return;
    const selOp = document.getElementById("sim-operation");
    const op = selOp ? selOp.value : "head";

    let resDF = null;
    let codeStr = "";
    let extra = {};
    const dsNom = currentDatasetKey;
    const fichierCSV = window.DATASETS[currentDatasetKey].fichier;

    const canvasCont = document.getElementById("sim-canvas-cont");
    const canvas = document.getElementById("sim-canvas");
    if (canvasCont) canvasCont.style.display = "none";

    if (op === "head") {
      const n = parseInt(document.getElementById("p-n")?.value, 10) || 3;
      resDF = activeDF.head(n);
      codeStr = `import pandas\n\n${dsNom} = pandas.read_csv("data/${fichierCSV}", sep=";")\nprint(${dsNom}.head(${n}))`;
    } else if (op === "tail") {
      const n = parseInt(document.getElementById("p-n")?.value, 10) || 3;
      resDF = activeDF.tail(n);
      codeStr = `import pandas\n\n${dsNom} = pandas.read_csv("data/${fichierCSV}", sep=";")\nprint(${dsNom}.tail(${n}))`;
    } else if (op === "shape") {
      const dims = activeDF.shape;
      extra.isShape = true;
      resDF = new window.MiniPandas.DataFrame([{ Lignes: dims[0], Colonnes: dims[1] }], ["Lignes", "Colonnes"]);
      codeStr = `import pandas\n\n${dsNom} = pandas.read_csv("data/${fichierCSV}", sep=";")\nprint(${dsNom}.shape)`;
    } else if (op === "columns") {
      const cols = activeDF.columns;
      resDF = new window.MiniPandas.DataFrame(cols.map((c, i) => ({ Position: i, NomColonne: c })), ["Position", "NomColonne"]);
      codeStr = `import pandas\n\n${dsNom} = pandas.read_csv("data/${fichierCSV}", sep=";")\nprint(${dsNom}.columns)`;
    } else if (op === "dtypes") {
      const dtypes = activeDF.dtypes;
      resDF = new window.MiniPandas.DataFrame(Object.entries(dtypes).map(([k, v]) => ({ Colonne: k, Type: v })), ["Colonne", "Type"]);
      codeStr = `import pandas\n\n${dsNom} = pandas.read_csv("data/${fichierCSV}", sep=";")\nprint(${dsNom}.dtypes)`;
    } else if (op === "info") {
      const infoText = activeDF.info();
      extra.isTextOnly = true;
      extra.text = infoText;
      codeStr = `import pandas\n\n${dsNom} = pandas.read_csv("data/${fichierCSV}", sep=";")\n${dsNom}.info()`;
    } else if (op === "describe") {
      resDF = activeDF.describe();
      codeStr = `import pandas\n\n${dsNom} = pandas.read_csv("data/${fichierCSV}", sep=";")\nprint(${dsNom}.describe())`;
    } else if (op === "rename") {
      const oldCol = document.getElementById("p-old-col")?.value;
      const newCol = document.getElementById("p-new-col")?.value || "NouveauNom";
      resDF = activeDF.renameColumn(oldCol, newCol);
      codeStr = `import pandas\n\n${dsNom} = pandas.read_csv("data/${fichierCSV}", sep=";")\n${dsNom} = ${dsNom}.rename(columns={"${oldCol}": "${newCol}"})\nprint(${dsNom}.head())`;
    } else if (op === "drop_col") {
      const dCol = document.getElementById("p-drop-col")?.value;
      resDF = activeDF.dropColumns(dCol);
      codeStr = `import pandas\n\n${dsNom} = pandas.read_csv("data/${fichierCSV}", sep=";")\n${dsNom} = ${dsNom}.drop(columns=["${dCol}"])\nprint(${dsNom}.head())`;
    } else if (op === "select_one") {
      const c = document.getElementById("p-col")?.value;
      resDF = activeDF.selectColumns(c);
      codeStr = `import pandas\n\n${dsNom} = pandas.read_csv("data/${fichierCSV}", sep=";")\nprint(${dsNom}["${c}"])`;
    } else if (op === "select_multi") {
      const c1 = document.getElementById("p-col1")?.value;
      const c2 = document.getElementById("p-col2")?.value;
      resDF = activeDF.selectColumns([c1, c2]);
      codeStr = `import pandas\n\n${dsNom} = pandas.read_csv("data/${fichierCSV}", sep=";")\nselection = ${dsNom}[["${c1}", "${c2}"]]\nprint(selection.head())`;
    } else if (op === "select_slice") {
      const st = parseInt(document.getElementById("p-slice-start")?.value, 10) || 0;
      const en = parseInt(document.getElementById("p-slice-end")?.value, 10) || 4;
      resDF = activeDF.selectSlice(st, en);
      codeStr = `import pandas\n\n${dsNom} = pandas.read_csv("data/${fichierCSV}", sep=";")\nprint(${dsNom}[${st}:${en}])`;
    } else if (op === "add_col") {
      const newCol = document.getElementById("p-newcol-name")?.value || "Total";
      const c1 = document.getElementById("p-op-col1")?.value;
      const math = document.getElementById("p-op-math")?.value || "*";
      const c2 = document.getElementById("p-op-col2")?.value;
      resDF = activeDF.addCalculatedColumn(newCol, c1, math, c2);
      codeStr = `import pandas\n\n${dsNom} = pandas.read_csv("data/${fichierCSV}", sep=";")\n${dsNom}["${newCol}"] = ${dsNom}["${c1}"] ${math} ${dsNom}["${c2}"]\nprint(${dsNom}.head())`;
    } else if (op === "isna") {
      resDF = activeDF.isna();
      codeStr = `import pandas\n\n${dsNom} = pandas.read_csv("data/${fichierCSV}", sep=";")\nprint(${dsNom}.isna())`;
    } else if (op === "isna_sum") {
      resDF = activeDF.isnaSum();
      codeStr = `import pandas\n\n${dsNom} = pandas.read_csv("data/${fichierCSV}", sep=";")\nprint(${dsNom}.isna().sum())`;
    } else if (op === "dropna") {
      resDF = activeDF.dropna();
      codeStr = `import pandas\n\n${dsNom} = pandas.read_csv("data/${fichierCSV}", sep=";")\n${dsNom} = ${dsNom}.dropna()\nprint(${dsNom})`;
    } else if (op === "fillna") {
      const val = document.getElementById("p-fill-val")?.value || "0";
      resDF = activeDF.fillna(val);
      codeStr = `import pandas\n\n${dsNom} = pandas.read_csv("data/${fichierCSV}", sep=";")\n${dsNom} = ${dsNom}.fillna(${val})\nprint(${dsNom})`;
    } else if (op === "drop_duplicates") {
      resDF = activeDF.dropDuplicates();
      codeStr = `import pandas\n\n${dsNom} = pandas.read_csv("data/${fichierCSV}", sep=";")\n${dsNom} = ${dsNom}.drop_duplicates()\nprint(${dsNom})`;
    } else if (op === "filter_cond") {
      const col = document.getElementById("p-f-col")?.value;
      const fOp = document.getElementById("p-f-op")?.value || ">";
      const val = document.getElementById("p-f-val")?.value || "0";
      resDF = activeDF.filterCondition(col, fOp, val);
      const valRepr = isNaN(val) ? `"${val}"` : val;
      codeStr = `import pandas\n\n${dsNom} = pandas.read_csv("data/${fichierCSV}", sep=";")\nresultat = ${dsNom}[${dsNom}["${col}"] ${fOp} ${valRepr}]\nprint(resultat)`;
    } else if (op === "filter_compound") {
      const c1 = document.getElementById("p-c1-col")?.value;
      const op1 = document.getElementById("p-c1-op")?.value;
      const v1 = document.getElementById("p-c1-val")?.value;
      const logic = document.getElementById("p-logic-op")?.value || "&";
      const c2 = document.getElementById("p-c2-col")?.value;
      const op2 = document.getElementById("p-c2-op")?.value;
      const v2 = document.getElementById("p-c2-val")?.value;

      resDF = activeDF.filterCompound(c1, op1, v1, logic, c2, op2, v2);
      const v1Repr = isNaN(v1) ? `"${v1}"` : v1;
      const v2Repr = isNaN(v2) ? `"${v2}"` : v2;
      codeStr = `import pandas\n\n${dsNom} = pandas.read_csv("data/${fichierCSV}", sep=";")\ncond1 = (${dsNom}["${c1}"] ${op1} ${v1Repr})\ncond2 = (${dsNom}["${c2}"] ${op2} ${v2Repr})\nresultat = ${dsNom}[cond1 ${logic} cond2]\nprint(resultat)`;
    } else if (op === "filter_isin") {
      const col = document.getElementById("p-isin-col")?.value;
      const rawList = document.getElementById("p-isin-vals")?.value || "";
      const list = rawList.split(",").map(s => s.trim());
      resDF = activeDF.filterIsin(col, list);
      codeStr = `import pandas\n\n${dsNom} = pandas.read_csv("data/${fichierCSV}", sep=";")\nresultat = ${dsNom}[${dsNom}["${col}"].isin(${JSON.stringify(list)})]\nprint(resultat)`;
    } else if (op === "sort_values") {
      const col = document.getElementById("p-sort-col")?.value;
      const asc = (document.getElementById("p-sort-asc")?.value === "true");
      resDF = activeDF.sortValues(col, asc);
      codeStr = `import pandas\n\n${dsNom} = pandas.read_csv("data/${fichierCSV}", sep=";")\n${dsNom} = ${dsNom}.sort_values(by="${col}", ascending=${asc ? "True" : "False"})\nprint(${dsNom})`;
    } else if (op === "stat_func") {
      const col = document.getElementById("p-stat-col")?.value;
      const fn = document.getElementById("p-stat-fn")?.value || "sum";
      const val = activeDF.stats(col, fn);
      extra.statVal = val;
      resDF = new window.MiniPandas.DataFrame([{ Colonne: col, Statistique: fn, Valeur: val }], ["Colonne", "Statistique", "Valeur"]);
      codeStr = `import pandas\n\n${dsNom} = pandas.read_csv("data/${fichierCSV}", sep=";")\nresultat = ${dsNom}["${col}"].${fn}()\nprint("Résultat ${fn} :", resultat)`;
    } else if (op === "groupby") {
      const grpCol = document.getElementById("p-grp-col")?.value;
      const trgCol = document.getElementById("p-grp-target")?.value;
      const aggFn = document.getElementById("p-grp-fn")?.value || "sum";
      resDF = activeDF.groupby(grpCol, trgCol, aggFn);
      codeStr = `import pandas\n\n${dsNom} = pandas.read_csv("data/${fichierCSV}", sep=";")\nsynthese = ${dsNom}.groupby("${grpCol}")["${trgCol}"].${aggFn}()\nprint(synthese)`;
    } else if (op.startsWith("plot_")) {
      const xCol = document.getElementById("p-plot-x")?.value;
      const yCol = document.getElementById("p-plot-y")?.value;
      const grouped = activeDF.groupby(xCol, yCol, "sum");
      resDF = grouped;
      extra.isPlot = true;

      if (canvasCont && canvas) {
        canvasCont.style.display = "block";
        const kind = (op === "plot_bar") ? "bar" : (op === "plot_line" ? "line" : "pie");
        tracerGraphique(canvas, grouped, xCol, `${yCol}_sum`, kind);
      }

      const pyKind = (op === "plot_bar") ? "bar" : (op === "plot_line" ? "line" : "pie");
      codeStr = `import pandas\nimport matplotlib.pyplot as plt\n\n${dsNom} = pandas.read_csv("data/${fichierCSV}", sep=";")\nsynthese = ${dsNom}.groupby("${xCol}")["${yCol}"].sum()\n\nsynthese.plot(kind="${pyKind}", color="#143d86")\nplt.title("${yCol} selon ${xCol}")\nplt.xlabel("${xCol}")\nplt.ylabel("${yCol}")\nplt.tight_layout()\nplt.show()`;
    }

    currentGeneratedCode = codeStr;
    window.lastSimDF = resDF;

    // Afficher le code Python
    const codeEl = document.getElementById("sim-code");
    if (codeEl) codeEl.textContent = codeStr;

    // Afficher le résultat
    const resEl = document.getElementById("sim-resultat");
    const dimsEl = document.getElementById("sim-dims");

    if (extra.isTextOnly) {
      if (resEl) resEl.innerHTML = `<pre class="sortie" style="margin-top:0;">${extra.text}</pre>`;
      if (dimsEl) dimsEl.innerHTML = ``;
    } else if (resDF) {
      if (resEl) resEl.innerHTML = resDF.toHTML();
      if (dimsEl) {
        dimsEl.innerHTML = `<span class="badge-shape">${resDF.rows.length} lignes × ${resDF.columns.length} colonnes</span>`;
      }
    }

    // Activer le bouton garder le résultat si applicable
    const btnGarder = document.getElementById("sim-btn-garder");
    if (btnGarder) {
      btnGarder.disabled = !resDF || extra.isTextOnly || op.startsWith("plot_");
    }

    // Vérifier les défis
    verifierDefis(op, resDF, extra);
  }

  function garderResultat() {
    if (window.lastSimDF && window.lastSimDF.rows.length > 0) {
      activeDF = window.lastSimDF.clone();
      const selOp = document.getElementById("sim-operation");
      historyOps.push(selOp ? selOp.options[selOp.selectedIndex]?.text : "Opération");
      mettreAJourHistorique();
      mettreAJourParametres();
      executer();
    }
  }

  function reinitialiser() {
    if (baseDF) {
      activeDF = baseDF.clone();
      historyOps = [];
      mettreAJourHistorique();
      mettreAJourParametres();
      executer();
    }
  }

  function mettreAJourHistorique() {
    const el = document.getElementById("sim-historique");
    if (!el) return;
    if (historyOps.length === 0) {
      el.innerHTML = "<em>(Jeu initial sans filtre cumulé)</em>";
    } else {
      el.innerHTML = "<ol>" + historyOps.map(op => `<li>${op}</li>`).join("") + "</ol>";
    }
  }

  function copierCode() {
    if (!currentGeneratedCode) return;
    navigator.clipboard.writeText(currentGeneratedCode).then(() => {
      const btn = document.getElementById("sim-btn-copier");
      if (btn) {
        const txt = btn.textContent;
        btn.textContent = "✓ Copié !";
        setTimeout(() => { btn.textContent = txt; }, 1600);
      }
    });
  }

  // Tracé graphique Matplotlib simulé dans Canvas HTML5
  function tracerGraphique(canvas, df, colX, colY, kind) {
    const ctx = canvas.getContext("2d");
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    const labels = df.rows.map(r => String(r[colX]));
    const values = df.rows.map(r => Number(r[colY]) || 0);
    const maxVal = Math.max(...values, 1);

    const margin = { top: 30, right: 30, bottom: 60, left: 60 };
    const chartW = w - margin.left - margin.right;
    const chartH = h - margin.top - margin.bottom;

    if (kind === "bar") {
      const barW = chartW / labels.length * 0.65;
      const gap = chartW / labels.length;

      // Axes
      ctx.strokeStyle = "#94a3b8";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(margin.left, margin.top);
      ctx.lineTo(margin.left, h - margin.bottom);
      ctx.lineTo(w - margin.right, h - margin.bottom);
      ctx.stroke();

      // Lignes de guidage horizontales
      ctx.strokeStyle = "#e2e8f0";
      ctx.lineWidth = 1;
      for (let i = 0; i <= 4; i++) {
        const y = h - margin.bottom - (chartH / 4) * i;
        ctx.beginPath();
        ctx.moveTo(margin.left, y);
        ctx.lineTo(w - margin.right, y);
        ctx.stroke();

        ctx.fillStyle = "#64748b";
        ctx.font = "11px sans-serif";
        ctx.textAlign = "right";
        ctx.fillText(Math.round((maxVal / 4) * i), margin.left - 8, y + 4);
      }

      // Barres
      labels.forEach((lbl, i) => {
        const val = values[i];
        const barH = (val / maxVal) * chartH;
        const x = margin.left + i * gap + (gap - barW) / 2;
        const y = h - margin.bottom - barH;

        ctx.fillStyle = "#143d86";
        ctx.fillRect(x, y, barW, barH);

        // Valeur au dessus de la barre
        ctx.fillStyle = "#0b2559";
        ctx.font = "bold 11px sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(val, x + barW / 2, y - 6);

        // Label axe X
        ctx.fillStyle = "#334155";
        ctx.font = "12px sans-serif";
        ctx.fillText(lbl, x + barW / 2, h - margin.bottom + 20);
      });
    } else if (kind === "line") {
      // Axes
      ctx.strokeStyle = "#94a3b8";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(margin.left, margin.top);
      ctx.lineTo(margin.left, h - margin.bottom);
      ctx.lineTo(w - margin.right, h - margin.bottom);
      ctx.stroke();

      const step = chartW / (labels.length - 1 || 1);
      const points = [];

      labels.forEach((lbl, i) => {
        const val = values[i];
        const x = margin.left + i * step;
        const y = h - margin.bottom - (val / maxVal) * chartH;
        points.push({ x, y, val, lbl });
      });

      // Ligne
      ctx.strokeStyle = "#143d86";
      ctx.lineWidth = 3;
      ctx.beginPath();
      points.forEach((pt, i) => {
        if (i === 0) ctx.moveTo(pt.x, pt.y);
        else ctx.lineTo(pt.x, pt.y);
      });
      ctx.stroke();

      // Points et labels
      points.forEach((pt) => {
        ctx.fillStyle = "#f5b301";
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#0b2559";
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.fillStyle = "#0b2559";
        ctx.font = "bold 11px sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(pt.val, pt.x, pt.y - 10);

        ctx.fillStyle = "#334155";
        ctx.font = "12px sans-serif";
        ctx.fillText(pt.lbl, pt.x, h - margin.bottom + 20);
      });
    } else if (kind === "pie") {
      const total = values.reduce((a, b) => a + b, 0) || 1;
      const cx = w / 2 - 60;
      const cy = h / 2;
      const radius = Math.min(chartW, chartH) / 2 - 10;
      let startAngle = 0;

      const colors = ["#143d86", "#f5b301", "#1e7a34", "#b3261e", "#7c3aed", "#0284c7"];

      labels.forEach((lbl, i) => {
        const val = values[i];
        const sliceAngle = (val / total) * Math.PI * 2;

        ctx.fillStyle = colors[i % colors.length];
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.arc(cx, cy, radius, startAngle, startAngle + sliceAngle);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 2;
        ctx.stroke();

        startAngle += sliceAngle;
      });

      // Légende
      const legX = cx + radius + 30;
      let legY = cy - (labels.length * 20) / 2;
      labels.forEach((lbl, i) => {
        ctx.fillStyle = colors[i % colors.length];
        ctx.fillRect(legX, legY, 14, 14);
        ctx.fillStyle = "#1e293b";
        ctx.font = "12px sans-serif";
        ctx.textAlign = "left";
        const pct = Math.round((values[i] / total) * 100);
        ctx.fillText(`${lbl} : ${values[i]} (${pct}%)`, legX + 22, legY + 12);
        legY += 24;
      });
    }
  }

  // Section Défis
  function initDefis() {
    const listEl = document.getElementById("defis-liste");
    if (!listEl) return;

    listEl.innerHTML = "";
    DEFIS.forEach((d) => {
      const card = document.createElement("div");
      card.className = "defi-card";
      card.id = `card-${d.id}`;
      card.innerHTML = `
        <span class="niveau ${d.niveau}">${d.chapitre}</span>
        <h4>${d.titre}</h4>
        <p>${d.description}</p>
        <div class="defi-consigne">Jeu requis : <strong>${d.dataset}.csv</strong></div>
        <button type="button" class="btn" style="padding:6px 14px;font-size:0.82rem;">Lancer ce défi</button>
      `;
      card.addEventListener("click", () => lancerDefi(d));
      listEl.appendChild(card);
    });
  }

  function lancerDefi(defi) {
    activeDefi = defi;
    // Charger le dataset demandé
    const selDataset = document.getElementById("sim-dataset");
    if (selDataset && selDataset.value !== defi.dataset) {
      selDataset.value = defi.dataset;
      chargerDataset(defi.dataset);
    }
    // Basculer vers l'onglet simulateur
    const simTabBtn = document.querySelector('.onglet-btn[data-vue="sim"]');
    if (simTabBtn) simTabBtn.click();

    // Afficher une alerte de défi actif
    const alertBox = document.getElementById("sim-defi-banner");
    if (alertBox) {
      alertBox.style.display = "block";
      alertBox.innerHTML = `<strong>🎯 ${defi.titre} actif :</strong> ${defi.description} (Jeu : <code>${defi.dataset}</code>)`;
    }
  }

  function verifierDefis(op, resDF, extra) {
    if (!activeDefi) return;
    if (activeDefi.dataset === currentDatasetKey && activeDefi.verifier(resDF, extra)) {
      const card = document.getElementById(`card-${activeDefi.id}`);
      if (card) card.classList.add("reussi");

      const alertBox = document.getElementById("sim-defi-banner");
      if (alertBox) {
        alertBox.className = "boite retenir";
        alertBox.innerHTML = `<strong>🎉 Bravo ! ${activeDefi.titre} réussi avec succès !</strong> L'instruction pandas correspondante a été validée.`;
      }
    }
  }
})();
