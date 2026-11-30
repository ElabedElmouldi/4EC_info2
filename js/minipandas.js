// minipandas.js — Moteur d'émulation pandas côté client pour 4EC_info2
// Conforme au programme officiel d'Analyse de Données (4ème Économie et Gestion)

(function () {
  const root = typeof globalThis !== 'undefined' ? globalThis : this;
  const MiniPandas = (function () {
  class DataFrame {
    constructor(rows, columns, options = {}) {
      this.columns = columns ? [...columns] : [];
      if (!columns && rows && rows.length > 0) {
        this.columns = Object.keys(rows[0]);
      }
      // Deep clone rows to avoid side-effects
      this.rows = rows ? rows.map(r => ({ ...r })) : [];
      this.index = options.index ? [...options.index] : this.rows.map((_, i) => i);
      this.name = options.name || "df";
      this.customDtypes = options.dtypes || {};
    }

    get shape() {
      return [this.rows.length, this.columns.length];
    }

    get dtypes() {
      const res = {};
      for (const col of this.columns) {
        if (this.customDtypes[col]) {
          res[col] = this.customDtypes[col];
          continue;
        }
        let hasFloat = false;
        let isNum = true;
        let count = 0;
        for (const row of this.rows) {
          const val = row[col];
          if (val === null || val === undefined || val === "") continue;
          count++;
          if (typeof val === "number") {
            if (!Number.isInteger(val)) hasFloat = true;
          } else {
            isNum = false;
            break;
          }
        }
        if (count === 0 || !isNum) {
          res[col] = "object";
        } else if (hasFloat) {
          res[col] = "float64";
        } else {
          res[col] = "int64";
        }
      }
      return res;
    }

    clone() {
      return new DataFrame(this.rows, this.columns, {
        index: this.index,
        name: this.name,
        dtypes: { ...this.customDtypes }
      });
    }

    head(n = 5) {
      n = Math.max(0, parseInt(n, 10) || 5);
      const sliceRows = this.rows.slice(0, n);
      const sliceIdx = this.index.slice(0, n);
      return new DataFrame(sliceRows, this.columns, { index: sliceIdx, name: `${this.name}.head(${n})`, dtypes: this.dtypes });
    }

    tail(n = 5) {
      n = Math.max(0, parseInt(n, 10) || 5);
      const start = Math.max(0, this.rows.length - n);
      const sliceRows = this.rows.slice(start);
      const sliceIdx = this.index.slice(start);
      return new DataFrame(sliceRows, this.columns, { index: sliceIdx, name: `${this.name}.tail(${n})`, dtypes: this.dtypes });
    }

    info() {
      const types = this.dtypes;
      let nonNullCounts = {};
      for (const col of this.columns) {
        nonNullCounts[col] = 0;
        for (const r of this.rows) {
          if (r[col] !== null && r[col] !== undefined && r[col] !== "" && !Number.isNaN(r[col])) {
            nonNullCounts[col]++;
          }
        }
      }

      let lines = [
        `<class 'pandas.core.frame.DataFrame'>`,
        `RangeIndex: ${this.rows.length} entries, 0 to ${Math.max(0, this.rows.length - 1)}`,
        `Data columns (total ${this.columns.length} columns):`,
        ` #   Column        Non-Null Count  Dtype  `,
        `---  ------        --------------  -----  `
      ];

      this.columns.forEach((col, idx) => {
        const numStr = String(idx).padEnd(3, " ");
        const colStr = String(col).padEnd(14, " ");
        const cntStr = `${nonNullCounts[col]} non-null`.padEnd(16, " ");
        const dtStr = types[col];
        lines.push(` ${numStr} ${colStr}${cntStr}${dtStr}`);
      });

      const dtypeCounts = {};
      Object.values(types).forEach(t => {
        dtypeCounts[t] = (dtypeCounts[t] || 0) + 1;
      });
      const dtypesSummary = Object.entries(dtypeCounts)
        .map(([k, v]) => `${k}(${v})`)
        .join(", ");

      lines.push(`dtypes: ${dtypesSummary}`);
      lines.push(`memory usage: ${(this.rows.length * this.columns.length * 8 + 128)} bytes`);
      return lines.join("\n");
    }

    describe() {
      const types = this.dtypes;
      const numCols = this.columns.filter(c => types[c] === "int64" || types[c] === "float64");
      if (numCols.length === 0) {
        return new DataFrame([], [], { name: "describe" });
      }

      const metrics = ["count", "mean", "std", "min", "25%", "50%", "75%", "max"];
      const stats = {};
      for (const m of metrics) stats[m] = {};

      for (const col of numCols) {
        const vals = this.rows
          .map(r => r[col])
          .filter(v => typeof v === "number" && !Number.isNaN(v))
          .sort((a, b) => a - b);

        const count = vals.length;
        stats["count"][col] = count;
        if (count === 0) {
          for (const m of metrics.slice(1)) stats[m][col] = NaN;
          continue;
        }

        const sum = vals.reduce((acc, v) => acc + v, 0);
        const mean = sum / count;
        stats["mean"][col] = Math.round(mean * 100) / 100;

        const variance = vals.reduce((acc, v) => acc + Math.pow(v - mean, 2), 0) / (count > 1 ? count - 1 : 1);
        stats["std"][col] = count > 1 ? Math.round(Math.sqrt(variance) * 100) / 100 : 0;

        stats["min"][col] = vals[0];
        stats["max"][col] = vals[count - 1];

        const quantile = q => {
          const pos = (count - 1) * q;
          const base = Math.floor(pos);
          const rest = pos - base;
          if (vals[base + 1] !== undefined) {
            return vals[base] + rest * (vals[base + 1] - vals[base]);
          }
          return vals[base];
        };

        stats["25%"][col] = Math.round(quantile(0.25) * 100) / 100;
        stats["50%"][col] = Math.round(quantile(0.50) * 100) / 100;
        stats["75%"][col] = Math.round(quantile(0.75) * 100) / 100;
      }

      const resRows = metrics.map(m => {
        const row = { metric: m };
        for (const col of numCols) row[col] = stats[m][col];
        return row;
      });

      return new DataFrame(resRows, ["metric", ...numCols], { index: metrics, name: `${this.name}.describe()` });
    }

    selectColumns(cols) {
      if (typeof cols === "string") cols = [cols];
      const validCols = cols.filter(c => this.columns.includes(c));
      const newRows = this.rows.map(r => {
        const o = {};
        for (const c of validCols) o[c] = r[c];
        return o;
      });
      return new DataFrame(newRows, validCols, { index: this.index, name: `Sélection [${validCols.join(', ')}]` });
    }

    selectSlice(start, end) {
      start = Math.max(0, parseInt(start, 10) || 0);
      end = Math.min(this.rows.length, parseInt(end, 10) || this.rows.length);
      const newRows = this.rows.slice(start, end);
      const newIdx = this.index.slice(start, end);
      return new DataFrame(newRows, this.columns, { index: newIdx, name: `${this.name}[${start}:${end}]` });
    }

    filterCondition(col, op, rawVal) {
      if (!this.columns.includes(col)) return this;
      let val = rawVal;
      const colType = this.dtypes[col];
      if (colType === "int64" || colType === "float64") {
        val = parseFloat(rawVal);
      }

      const filtered = [];
      const newIdx = [];
      for (let i = 0; i < this.rows.length; i++) {
        const rowVal = this.rows[i][col];
        let ok = false;
        if (op === "==") ok = (rowVal == val);
        else if (op === "!=") ok = (rowVal != val);
        else if (op === ">") ok = (Number(rowVal) > Number(val));
        else if (op === ">=") ok = (Number(rowVal) >= Number(val));
        else if (op === "<") ok = (Number(rowVal) < Number(val));
        else if (op === "<=") ok = (Number(rowVal) <= Number(val));
        else if (op === "contains") {
          ok = String(rowVal || "").toLowerCase().includes(String(rawVal || "").toLowerCase());
        }

        if (ok) {
          filtered.push({ ...this.rows[i] });
          newIdx.push(this.index[i]);
        }
      }
      return new DataFrame(filtered, this.columns, { index: newIdx, name: `Filtre (${col} ${op} ${rawVal})` });
    }

    filterCompound(c1, op1, v1, logic, c2, op2, v2) {
      const df1 = this.filterCondition(c1, op1, v1);
      const df2 = this.filterCondition(c2, op2, v2);
      const set1 = new Set(df1.index);
      const set2 = new Set(df2.index);

      let keepIdx;
      if (logic === "&" || logic === "ET") {
        keepIdx = this.index.filter(idx => set1.has(idx) && set2.has(idx));
      } else {
        keepIdx = this.index.filter(idx => set1.has(idx) || set2.has(idx));
      }

      const resRows = [];
      const resIdx = [];
      for (let i = 0; i < this.rows.length; i++) {
        const idx = this.index[i];
        if (keepIdx.includes(idx)) {
          resRows.push({ ...this.rows[i] });
          resIdx.push(idx);
        }
      }
      return new DataFrame(resRows, this.columns, { index: resIdx, name: `Filtre combiné` });
    }

    filterIsin(col, list) {
      if (!this.columns.includes(col)) return this;
      const search = Array.isArray(list) ? list.map(v => String(v).trim().toLowerCase()) : [];
      const resRows = [];
      const resIdx = [];
      for (let i = 0; i < this.rows.length; i++) {
        const v = String(this.rows[i][col] || "").trim().toLowerCase();
        if (search.includes(v)) {
          resRows.push({ ...this.rows[i] });
          resIdx.push(this.index[i]);
        }
      }
      return new DataFrame(resRows, this.columns, { index: resIdx, name: `${this.name}[${col}.isin(...)]` });
    }

    sortValues(col, ascending = true) {
      if (!this.columns.includes(col)) return this;
      const combined = this.rows.map((row, i) => ({ row, idx: this.index[i] }));
      const isNum = (this.dtypes[col] === "int64" || this.dtypes[col] === "float64");

      combined.sort((a, b) => {
        let va = a.row[col];
        let vb = b.row[col];
        if (va === null || va === undefined) return 1;
        if (vb === null || vb === undefined) return -1;
        if (isNum) {
          return ascending ? va - vb : vb - va;
        } else {
          const sa = String(va).localeCompare(String(vb), "fr", { numeric: true });
          return ascending ? sa : -sa;
        }
      });

      const sortedRows = combined.map(c => ({ ...c.row }));
      const sortedIdx = combined.map(c => c.idx);
      return new DataFrame(sortedRows, this.columns, { index: sortedIdx, name: `Tri (${col})` });
    }

    addCalculatedColumn(newCol, col1, op, col2OrNum) {
      const num2 = parseFloat(col2OrNum);
      const isNum2 = !Number.isNaN(num2) && String(col2OrNum).trim() !== "" && !this.columns.includes(col2OrNum);

      const newRows = this.rows.map(r => {
        const row = { ...r };
        const v1 = parseFloat(r[col1]) || 0;
        const v2 = isNum2 ? num2 : (parseFloat(r[col2OrNum]) || 0);
        let res = 0;
        if (op === "+") res = v1 + v2;
        else if (op === "-") res = v1 - v2;
        else if (op === "*") res = v1 * v2;
        else if (op === "/") res = v2 !== 0 ? Math.round((v1 / v2) * 100) / 100 : NaN;
        row[newCol] = res;
        return row;
      });

      const newCols = this.columns.includes(newCol) ? [...this.columns] : [...this.columns, newCol];
      return new DataFrame(newRows, newCols, { index: this.index, name: `Ajout colonne ${newCol}` });
    }

    renameColumn(oldName, newName) {
      if (!this.columns.includes(oldName) || !newName) return this;
      const newCols = this.columns.map(c => c === oldName ? newName : c);
      const newRows = this.rows.map(r => {
        const row = {};
        for (const c of this.columns) {
          if (c === oldName) row[newName] = r[c];
          else row[c] = r[c];
        }
        return row;
      });
      return new DataFrame(newRows, newCols, { index: this.index, name: `Renommage ${oldName} -> ${newName}` });
    }

    dropColumns(cols) {
      if (typeof cols === "string") cols = [cols];
      const newCols = this.columns.filter(c => !cols.includes(c));
      const newRows = this.rows.map(r => {
        const o = {};
        for (const c of newCols) o[c] = r[c];
        return o;
      });
      return new DataFrame(newRows, newCols, { index: this.index, name: `Suppression colonnes` });
    }

    dropIndex(indices) {
      if (!Array.isArray(indices)) indices = [indices];
      indices = indices.map(x => parseInt(x, 10));
      const resRows = [];
      const resIdx = [];
      for (let i = 0; i < this.rows.length; i++) {
        if (!indices.includes(this.index[i])) {
          resRows.push({ ...this.rows[i] });
          resIdx.push(this.index[i]);
        }
      }
      return new DataFrame(resRows, this.columns, { index: resIdx, name: `Suppression lignes` });
    }

    isna() {
      const boolRows = this.rows.map(r => {
        const o = {};
        for (const c of this.columns) {
          const v = r[c];
          o[c] = (v === null || v === undefined || v === "" || (typeof v === "number" && Number.isNaN(v)));
        }
        return o;
      });
      return new DataFrame(boolRows, this.columns, { index: this.index, name: `${this.name}.isna()` });
    }

    isnaSum() {
      const counts = {};
      for (const col of this.columns) counts[col] = 0;
      for (const r of this.rows) {
        for (const col of this.columns) {
          const v = r[col];
          if (v === null || v === undefined || v === "" || (typeof v === "number" && Number.isNaN(v))) {
            counts[col]++;
          }
        }
      }
      const resRows = Object.entries(counts).map(([col, cnt]) => ({ Colonne: col, "Valeurs manquantes": cnt }));
      return new DataFrame(resRows, ["Colonne", "Valeurs manquantes"], { name: `${this.name}.isna().sum()` });
    }

    dropna() {
      const resRows = [];
      const resIdx = [];
      for (let i = 0; i < this.rows.length; i++) {
        let hasNull = false;
        for (const c of this.columns) {
          const v = this.rows[i][c];
          if (v === null || v === undefined || v === "" || (typeof v === "number" && Number.isNaN(v))) {
            hasNull = true;
            break;
          }
        }
        if (!hasNull) {
          resRows.push({ ...this.rows[i] });
          resIdx.push(this.index[i]);
        }
      }
      return new DataFrame(resRows, this.columns, { index: resIdx, name: `${this.name}.dropna()` });
    }

    fillna(replaceVal) {
      const resRows = this.rows.map(r => {
        const o = { ...r };
        for (const c of this.columns) {
          const v = o[c];
          if (v === null || v === undefined || v === "" || (typeof v === "number" && Number.isNaN(v))) {
            const parsedNum = parseFloat(replaceVal);
            o[c] = !Number.isNaN(parsedNum) && String(replaceVal).trim() !== "" ? parsedNum : replaceVal;
          }
        }
        return o;
      });
      return new DataFrame(resRows, this.columns, { index: this.index, name: `${this.name}.fillna(${replaceVal})` });
    }

    dropDuplicates() {
      const seen = new Set();
      const resRows = [];
      const resIdx = [];
      for (let i = 0; i < this.rows.length; i++) {
        const key = JSON.stringify(this.rows[i]);
        if (!seen.has(key)) {
          seen.add(key);
          resRows.push({ ...this.rows[i] });
          resIdx.push(this.index[i]);
        }
      }
      return new DataFrame(resRows, this.columns, { index: resIdx, name: `${this.name}.drop_duplicates()` });
    }

    stats(col, func) {
      if (!this.columns.includes(col)) return NaN;
      const vals = this.rows
        .map(r => r[col])
        .filter(v => typeof v === "number" && !Number.isNaN(v))
        .sort((a, b) => a - b);

      if (vals.length === 0) return 0;
      if (func === "count") return vals.length;
      if (func === "sum") return Math.round(vals.reduce((a, b) => a + b, 0) * 100) / 100;
      if (func === "mean") return Math.round((vals.reduce((a, b) => a + b, 0) / vals.length) * 100) / 100;
      if (func === "min") return vals[0];
      if (func === "max") return vals[vals.length - 1];
      if (func === "median") {
        const mid = Math.floor(vals.length / 2);
        return vals.length % 2 !== 0 ? vals[mid] : (vals[mid - 1] + vals[mid]) / 2;
      }
      return NaN;
    }

    groupby(groupCol, targetCol, aggFunc = "sum") {
      if (!this.columns.includes(groupCol) || !this.columns.includes(targetCol)) return this;
      const groups = {};

      for (const row of this.rows) {
        const gKey = row[groupCol] !== null && row[groupCol] !== undefined ? String(row[groupCol]) : "NaN";
        if (!groups[gKey]) groups[gKey] = [];
        const val = parseFloat(row[targetCol]);
        if (!Number.isNaN(val)) {
          groups[gKey].push(val);
        }
      }

      const resRows = [];
      for (const [key, vals] of Object.entries(groups)) {
        let result = 0;
        if (vals.length > 0) {
          if (aggFunc === "sum") result = vals.reduce((a, b) => a + b, 0);
          else if (aggFunc === "mean") result = vals.reduce((a, b) => a + b, 0) / vals.length;
          else if (aggFunc === "count") result = vals.length;
          else if (aggFunc === "min") result = Math.min(...vals);
          else if (aggFunc === "max") result = Math.max(...vals);
        }
        resRows.push({
          [groupCol]: key,
          [`${targetCol}_${aggFunc}`]: Math.round(result * 100) / 100
        });
      }

      return new DataFrame(resRows, [groupCol, `${targetCol}_${aggFunc}`], {
        name: `Groupby (${groupCol})`
      });
    }

    toHTML(limit = 100) {
      if (this.rows.length === 0) {
        return "<p class='vide'><em>DataFrame vide (0 lignes)</em></p>";
      }
      const showRows = this.rows.slice(0, limit);
      let html = '<div class="tableau-defile"><table class="t"><thead><tr><th class="idx">Index</th>';
      for (const col of this.columns) {
        html += `<th>${escapeHTML(col)}</th>`;
      }
      html += '</tr></thead><tbody>';

      showRows.forEach((row, i) => {
        const rowIdx = this.index[i];
        html += `<tr><td class="idx">${rowIdx}</td>`;
        for (const col of this.columns) {
          const val = row[col];
          let cell = "";
          let cls = "";
          if (val === null || val === undefined || (typeof val === "number" && Number.isNaN(val))) {
            cell = "NaN";
            cls = "nan";
          } else if (typeof val === "boolean") {
            cell = val ? "True" : "False";
            cls = val ? "val-true" : "val-false";
          } else if (typeof val === "number") {
            cell = String(val);
            cls = "num";
          } else {
            cell = escapeHTML(String(val));
          }
          html += `<td class="${cls}">${cell}</td>`;
        }
        html += "</tr>";
      });

      html += '</tbody></table></div>';
      if (this.rows.length > limit) {
        html += `<p class="fil">... (${this.rows.length - limit} lignes supplémentaires masquées)</p>`;
      }
      return html;
    }

    toText(limit = 10) {
      if (this.rows.length === 0) return "Empty DataFrame\nColumns: []\nIndex: []";
      const showRows = this.rows.slice(0, limit);
      const colWidths = {};
      colWidths["__idx__"] = Math.max(5, String(this.rows.length).length);
      for (const c of this.columns) {
        let maxL = String(c).length;
        for (const r of showRows) {
          const val = r[c] === null || r[c] === undefined ? "NaN" : String(r[c]);
          if (val.length > maxL) maxL = val.length;
        }
        colWidths[c] = Math.min(25, maxL);
      }

      let header = "".padEnd(colWidths["__idx__"], " ");
      for (const c of this.columns) {
        header += "  " + String(c).padEnd(colWidths[c], " ");
      }

      const lines = [header];
      showRows.forEach((r, i) => {
        let line = String(this.index[i]).padEnd(colWidths["__idx__"], " ");
        for (const c of this.columns) {
          const val = r[c] === null || r[c] === undefined ? "NaN" : String(r[c]);
          line += "  " + val.padEnd(colWidths[c], " ");
        }
        lines.push(line);
      });

      if (this.rows.length > limit) {
        lines.push(`... [${this.rows.length} rows x ${this.columns.length} columns]`);
      }
      return lines.join("\n");
    }
  }

  function escapeHTML(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  return {
    DataFrame,
    fromDataset: function (datasetObj) {
      if (!datasetObj) return new DataFrame([], []);
      return new DataFrame(datasetObj.lignes, datasetObj.colonnes, {
        dtypes: datasetObj.types,
        name: "ventes"
      });
    }
  };
})();

  root.MiniPandas = MiniPandas;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = MiniPandas;
  }
})();
