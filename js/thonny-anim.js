// thonny-anim.js — Animation interactive de création et d'exécution dans Thonny IDE
// Spécifique au programme 4ème Économie et Gestion (Tunisie)

(function () {
  const SCENARIOS = {
    chap1: {
      nom: "Chapitres 1 & 2 : Premier script pandas",
      fichier: "exercice_1.py",
      dossier: "C:/4EC/",
      description: "Importer pandas, charger le fichier ventes.csv et afficher ses 3 premières lignes ainsi que ses dimensions.",
      code: `import pandas

# 1. Charger les données
ventes = pandas.read_csv("data/ventes.csv", sep=";")

# 2. Explorer le DataFrame
print("--- 3 premières lignes ---")
print(ventes.head(3))

print("\\n--- Dimensions (lignes, colonnes) ---")
print(ventes.shape)`,
      sortie: `>>> %Run exercice_1.py
--- 3 premières lignes ---
   Id     Produit     Categorie  Region  Quantite  PrixUnitaire
0   1  Imprimante  Informatique  Sousse         3           380
1   2      Chaise      Mobilier   Tunis         1           150
2   3     Armoire      Mobilier  Sousse         5           560

--- Dimensions (lignes, colonnes) ---
(12, 6)
>>> `
    },
    chap3: {
      nom: "Chapitre 3 : Sélection et filtrage",
      fichier: "filtre_ventes.py",
      dossier: "C:/4EC/",
      description: "Sélectionner des colonnes ciblées et filtrer les ventes dont le prix unitaire est supérieur à 300 DT.",
      code: `import pandas

ventes = pandas.read_csv("data/ventes.csv", sep=";")

# Sélection de deux colonnes
print(ventes[["Produit", "PrixUnitaire"]].head(4))

# Filtrage : prix supérieur à 300 DT
ventes_chères = ventes[ventes["PrixUnitaire"] > 300]
print("\\nVentes avec Prix > 300 DT :")
print(ventes_chères[["Produit", "Region", "PrixUnitaire"]])`,
      sortie: `>>> %Run filtre_ventes.py
      Produit  PrixUnitaire
0  Imprimante           380
1      Chaise           150
2     Armoire           560
3  Ordinateur          1250

Ventes avec Prix > 300 DT :
       Produit  Region  PrixUnitaire
0   Imprimante  Sousse           380
2      Armoire  Sousse           560
3   Ordinateur    Sfax          1250
4       Bureau   Tunis           420
8    Ecran 24"   Tunis           350
9  Table réuni Bizerte           680
>>> `
    },
    chap4: {
      nom: "Chapitre 4 : Nettoyage et colonne calculée",
      fichier: "calcul_total.py",
      dossier: "C:/4EC/",
      description: "Ajouter la colonne calculée 'MontantTotal' et supprimer les éventuelles valeurs manquantes.",
      code: `import pandas

ventes = pandas.read_csv("data/ventes.csv", sep=";")

# Ajouter une colonne calculée
ventes["MontantTotal"] = ventes["Quantite"] * ventes["PrixUnitaire"]

# Vérifier le résultat
print(ventes[["Produit", "Quantite", "PrixUnitaire", "MontantTotal"]].head(5))`,
      sortie: `>>> %Run calcul_total.py
      Produit  Quantite  PrixUnitaire  MontantTotal
0  Imprimante         3           380          1140
1      Chaise         1           150           150
2     Armoire         5           560          2800
3  Ordinateur         2          1250          2500
4      Bureau         4           420          1680
>>> `
    },
    chap5: {
      nom: "Chapitre 5 : Groupement et statistiques",
      fichier: "stat_region.py",
      dossier: "C:/4EC/",
      description: "Calculer la quantité totale vendue par région avec groupby et trier les résultats.",
      code: `import pandas

ventes = pandas.read_csv("data/ventes.csv", sep=";")

# Quantité totale vendue par Région
total_region = ventes.groupby("Region")["Quantite"].sum()
print("Quantités totales par région :")
print(total_region)

# Prix moyen des articles
print("\\nPrix unitaire moyen :", round(ventes["PrixUnitaire"].mean(), 2), "DT")`,
      sortie: `>>> %Run stat_region.py
Quantités totales par région :
Region
Bizerte     2
Nabeul      2
Sfax       15
Sousse     23
Tunis      15
Name: Quantite, dtype: int64

Prix unitaire moyen : 407.92 DT
>>> `
    },
    chap6: {
      nom: "Chapitre 6 : Graphique avec matplotlib",
      fichier: "graphique_ventes.py",
      dossier: "C:/4EC/",
      description: "Tracer un diagramme en barres représentant les quantités vendues par région.",
      code: `import pandas
import matplotlib.pyplot as plt

ventes = pandas.read_csv("data/ventes.csv", sep=";")

# Préparer les données pour le graphique
totaux = ventes.groupby("Region")["Quantite"].sum()

# Tracer le graphique à barres
totaux.plot(kind="bar", color="#143d86")
plt.title("Quantités vendues par Région")
plt.xlabel("Région")
plt.ylabel("Quantité totale")
plt.tight_layout()
plt.show()`,
      sortie: `>>> %Run graphique_ventes.py
[Graphique matplotlib ouvert dans une nouvelle fenêtre : Bar Chart (5 régions)]
>>> `
    }
  };

  class ThonnyStudio {
    constructor() {
      this.currentScenarioKey = "chap1";
      this.scenario = SCENARIOS.chap1;
      this.step = 1; // 1: Nouveau, 2: Saisie, 3: Enregistrer, 4: Exécuter, 5: Résultat
      this.isPlaying = false;
      this.timer = null;
      this.speed = 1000; // ms par étape en lecture auto
      this.customScenario = null;
    }

    init() {
      this.bindDOM();
      this.loadScenario("chap1");
    }

    bindDOM() {
      // Sélecteur de scénario
      this.elSelect = document.getElementById("thonny-scenario");
      if (this.elSelect) {
        this.elSelect.addEventListener("change", (e) => {
          this.loadScenario(e.target.value);
        });
      }

      // Pilules des étapes
      this.stepPills = document.querySelectorAll(".etape-pill");
      this.stepPills.forEach((pill) => {
        pill.addEventListener("click", () => {
          const s = parseInt(pill.getAttribute("data-etape"), 10);
          this.setStep(s);
        });
      });

      // Boutons du lecteur
      this.btnPlay = document.getElementById("thonny-btn-play");
      this.btnPrev = document.getElementById("thonny-btn-prev");
      this.btnNext = document.getElementById("thonny-btn-next");
      this.btnReset = document.getElementById("thonny-btn-reset");
      this.speedSelect = document.getElementById("thonny-speed");

      if (this.btnPlay) this.btnPlay.addEventListener("click", () => this.togglePlay());
      if (this.btnPrev) this.btnPrev.addEventListener("click", () => this.prevStep());
      if (this.btnNext) this.btnNext.addEventListener("click", () => this.nextStep());
      if (this.btnReset) this.btnReset.addEventListener("click", () => this.setStep(1));
      if (this.speedSelect) {
        this.speedSelect.addEventListener("change", (e) => {
          this.speed = parseInt(e.target.value, 10);
        });
      }

      // Clic interactif direct sur les boutons de Thonny
      const btnToolNew = document.getElementById("th-tool-new");
      const btnToolSave = document.getElementById("th-tool-save");
      const btnToolRun = document.getElementById("th-tool-run");

      if (btnToolNew) btnToolNew.addEventListener("click", () => this.setStep(2));
      if (btnToolSave) btnToolSave.addEventListener("click", () => this.triggerSaveStep());
      if (btnToolRun) btnToolRun.addEventListener("click", () => this.triggerRunStep());

      // Éléments d'affichage de Thonny
      this.elTitle = document.getElementById("th-win-title");
      this.elTab = document.getElementById("th-tab-name");
      this.elGutter = document.getElementById("th-gutter");
      this.elCodeArea = document.getElementById("th-code-area");
      this.elShellBody = document.getElementById("th-shell-body");
      this.elDialog = document.getElementById("th-dialog");
      this.elDialogFilename = document.getElementById("th-dialog-filename");
      this.elDialogSaveBtn = document.getElementById("th-dialog-save-btn");
      this.elDialogCancelBtn = document.getElementById("th-dialog-cancel-btn");

      if (this.elDialogSaveBtn) {
        this.elDialogSaveBtn.addEventListener("click", () => {
          if (this.elDialog) this.elDialog.style.display = "none";
          this.setStep(4);
        });
      }
      if (this.elDialogCancelBtn) {
        this.elDialogCancelBtn.addEventListener("click", () => {
          if (this.elDialog) this.elDialog.style.display = "none";
        });
      }
    }

    loadScenario(key) {
      this.pause();
      if (key === "custom" && this.customScenario) {
        this.scenario = this.customScenario;
      } else if (SCENARIOS[key]) {
        this.scenario = SCENARIOS[key];
        this.currentScenarioKey = key;
      }
      const descEl = document.getElementById("thonny-scenario-desc");
      if (descEl) descEl.textContent = this.scenario.description;

      this.setStep(1);
    }

    setCustomCode(codeStr, filename = "exercice_perso.py") {
      this.customScenario = {
        nom: "Code personnalisé du simulateur",
        fichier: filename,
        dossier: "C:/4EC/",
        description: "Script généré à partir de vos manipulations dans le simulateur pandas.",
        code: codeStr,
        sortie: `>>> %Run ${filename}\n[Exécution du script personnalisé pandas avec succès]\n>>> `
      };

      if (this.elSelect) {
        let opt = this.elSelect.querySelector('option[value="custom"]');
        if (!opt) {
          opt = document.createElement("option");
          opt.value = "custom";
          opt.textContent = "🚀 Mon code du simulateur";
          this.elSelect.appendChild(opt);
        }
        this.elSelect.value = "custom";
      }
      this.loadScenario("custom");
    }

    setStep(stepNum) {
      this.step = Math.max(1, Math.min(5, stepNum));
      this.renderStep();
    }

    nextStep() {
      if (this.step < 5) {
        this.setStep(this.step + 1);
      } else {
        this.pause();
      }
    }

    prevStep() {
      if (this.step > 1) {
        this.setStep(this.step - 1);
      }
    }

    togglePlay() {
      if (this.isPlaying) {
        this.pause();
      } else {
        this.play();
      }
    }

    play() {
      if (this.step >= 5) this.step = 1;
      this.isPlaying = true;
      if (this.btnPlay) this.btnPlay.innerHTML = "⏸ Pause";
      this.runPlayLoop();
    }

    pause() {
      this.isPlaying = false;
      if (this.timer) clearTimeout(this.timer);
      this.timer = null;
      if (this.btnPlay) this.btnPlay.innerHTML = "▶ Lecture auto";
    }

    runPlayLoop() {
      if (!this.isPlaying) return;
      this.renderStep();
      if (this.step < 5) {
        this.timer = setTimeout(() => {
          this.step++;
          this.runPlayLoop();
        }, this.speed * 2.2);
      } else {
        this.pause();
      }
    }

    triggerSaveStep() {
      if (this.step === 2) {
        this.setStep(3);
      }
    }

    triggerRunStep() {
      if (this.step >= 3) {
        this.setStep(5);
      }
    }

    renderStep() {
      // Mise à jour des pilules d'étapes
      this.stepPills.forEach((pill) => {
        const s = parseInt(pill.getAttribute("data-etape"), 10);
        pill.classList.remove("active", "done");
        if (s === this.step) {
          pill.classList.add("active");
        } else if (s < this.step) {
          pill.classList.add("done");
        }
      });

      // Boutons de la barre d'outils Thonny en surbrillance
      const btnNew = document.getElementById("th-tool-new");
      const btnSave = document.getElementById("th-tool-save");
      const btnRun = document.getElementById("th-tool-run");

      if (btnNew) btnNew.classList.toggle("highlight", this.step === 1);
      if (btnSave) btnSave.classList.toggle("highlight", this.step === 3);
      if (btnRun) btnRun.classList.toggle("highlight", this.step === 4);

      if (this.elDialog) this.elDialog.style.display = (this.step === 3) ? "flex" : "none";
      if (this.elDialogFilename) this.elDialogFilename.textContent = this.scenario.fichier;

      const lines = this.scenario.code.split("\n");

      // Étape 1 : Nouveau fichier vide
      if (this.step === 1) {
        if (this.elTitle) this.elTitle.textContent = "Thonny - <sans titre>";
        if (this.elTab) this.elTab.innerHTML = "📄 &lt;sans titre&gt; <span class='close-tab'>×</span>";
        if (this.elGutter) this.elGutter.innerHTML = "1";
        if (this.elCodeArea) this.elCodeArea.innerHTML = "<span class='thonny-cursor'></span>";
        if (this.elShellBody) {
          this.elShellBody.innerHTML = `Python 3.12.0 (Tunisie - 4ème Économie & Gestion)\n>>> <span class='thonny-cursor'></span>`;
        }
      }
      // Étape 2 : Saisie du code (sans encore être enregistré)
      else if (this.step === 2) {
        if (this.elTitle) this.elTitle.textContent = "Thonny - <sans titre> *";
        if (this.elTab) this.elTab.innerHTML = "📄 &lt;sans titre&gt; * <span class='close-tab'>×</span>";
        this.renderCodeWithGutter(lines);
        if (this.elShellBody) {
          this.elShellBody.innerHTML = `Python 3.12.0 (Tunisie - 4ème Économie & Gestion)\n>>> `;
        }
      }
      // Étape 3 : Boîte d'enregistrement affichée
      else if (this.step === 3) {
        if (this.elTitle) this.elTitle.textContent = "Thonny - <sans titre> *";
        if (this.elTab) this.elTab.innerHTML = "📄 &lt;sans titre&gt; * <span class='close-tab'>×</span>";
        this.renderCodeWithGutter(lines);
      }
      // Étape 4 : Fichier enregistré, prêt pour exécution (F5)
      else if (this.step === 4) {
        if (this.elTitle) this.elTitle.textContent = `Thonny - ${this.scenario.dossier}${this.scenario.fichier}`;
        if (this.elTab) this.elTab.innerHTML = `📄 ${this.scenario.fichier} <span class='close-tab'>×</span>`;
        this.renderCodeWithGutter(lines);
        if (this.elShellBody) {
          this.elShellBody.innerHTML = `Python 3.12.0 (Tunisie - 4ème Économie & Gestion)\n>>> <span style='color:#166534;font-weight:700;'>Appuyez sur Exécuter (F5) pour lancer le script...</span>`;
        }
      }
      // Étape 5 : Exécution terminée, résultat dans le Shell
      else if (this.step === 5) {
        if (this.elTitle) this.elTitle.textContent = `Thonny - ${this.scenario.dossier}${this.scenario.fichier}`;
        if (this.elTab) this.elTab.innerHTML = `📄 ${this.scenario.fichier} <span class='close-tab'>×</span>`;
        this.renderCodeWithGutter(lines);
        if (this.elShellBody) {
          const outputFormatted = escapeHTML(this.scenario.sortie)
            .replace(/&gt;&gt;&gt; %Run ([^\n]+)/g, "<span class='thonny-shell-prompt'>&gt;&gt;&gt;</span> <span class='thonny-shell-run'>%Run $1</span>")
            .replace(/&gt;&gt;&gt;/g, "<span class='thonny-shell-prompt'>&gt;&gt;&gt;</span>");
          this.elShellBody.innerHTML = outputFormatted + ` <span class='thonny-cursor'></span>`;
        }
      }
    }

    renderCodeWithGutter(lines) {
      if (this.elGutter) {
        this.elGutter.innerHTML = lines.map((_, i) => i + 1).join("<br>");
      }
      if (this.elCodeArea) {
        const highlighted = lines.map((l) => highlightPython(l)).join("\n");
        this.elCodeArea.innerHTML = highlighted;
      }
    }
  }

  function highlightPython(line) {
    if (line.trim().startsWith("#")) {
      return `<span style="color:#64748b;font-style:italic;">${escapeHTML(line)}</span>`;
    }
    let s = escapeHTML(line);
    // Chaînes de caractères
    s = s.replace(/(&quot;.*?&quot;|&#39;.*?&#39;|".*?"|'.*?')/g, '<span style="color:#16a34a;">$1</span>');
    // Mots-clés Python
    const keywords = ["import", "from", "as", "def", "return", "if", "else", "elif", "for", "in", "while", "True", "False", "None"];
    keywords.forEach((kw) => {
      const reg = new RegExp(`\\b${kw}\\b`, "g");
      s = s.replace(reg, `<span style="color:#9333ea;font-weight:700;">${kw}</span>`);
    });
    // Fonctions pandas / matplotlib communes
    const fns = ["read_csv", "read_excel", "head", "tail", "info", "describe", "groupby", "sum", "mean", "min", "max", "count", "dropna", "fillna", "drop_duplicates", "rename", "drop", "plot", "show", "title", "xlabel", "ylabel", "print", "round"];
    fns.forEach((fn) => {
      const reg = new RegExp(`\\b${fn}\\b(?=\\()`, "g");
      s = s.replace(reg, `<span style="color:#2563eb;font-weight:600;">${fn}</span>`);
    });
    return s;
  }

  function escapeHTML(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  // Export global
  window.ThonnyStudio = ThonnyStudio;
  window.initThonny = function () {
    const studio = new ThonnyStudio();
    studio.init();
    window.thonnyInstance = studio;
  };
})();
