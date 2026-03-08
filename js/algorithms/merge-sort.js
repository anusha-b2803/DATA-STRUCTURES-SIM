import { engine } from '../animation-engine.js';
import BubbleSortVisualizer from './bubble-sort.js';

export default class MergeSortVisualizer extends BubbleSortVisualizer {
    updateInfo() {
        const expl = document.getElementById('algo-explanation');
        if (expl) expl.textContent = "Merge Sort is a Divide and Conquer algorithm. It divides the input array into two halves, calls itself for the two halves, and then merges the two sorted halves.";

        const pseudo = document.getElementById('algo-pseudocode');
        if (pseudo) pseudo.innerHTML = `<code>
MergeSort(arr, l, r):
  if l < r:
    m = l + (r - l) / 2
    MergeSort(arr, l, m)
    MergeSort(arr, m + 1, r)
    Merge(arr, l, m, r)
        </code>`;

        const tc = document.getElementById('time-complexity');
        if (tc) tc.textContent = "Time: O(n log n)";

        const sc = document.getElementById('space-complexity');
        if (sc) sc.textContent = "Space: O(n)";
    }

    async sort() {
        const runId = engine.startNewRun();
        try {
            let n = this.array.length;
            let arrObj = this.array.map((val, idx) => ({ val, idx, id: `elem-${val}-${idx}` }));

            await this.mergeSort(arrObj, 0, n - 1, runId);

            for (let i = 0; i < n; i++) {
                d3.select(`#${arrObj[i].id} rect`).transition().duration(50).attr("fill", "var(--accent-green)").attr("stroke", "var(--accent-green)");
            }
            document.getElementById('step-description').textContent = "Array is fully sorted!";

            // Pause after completion
            engine.isPaused = true;
            const playIcon = document.querySelector('#play-pause i');
            if (playIcon) playIcon.className = 'fas fa-play';

        } catch (e) {
            if (e.message === "Animation Cancelled") return;
            throw e;
        }
    }

    async mergeSort(arrObj, l, r, runId) {
        if (l >= r) return;

        let m = Math.floor(l + (r - l) / 2);
        document.getElementById('step-description').textContent = `Dividing array: left [${l}-${m}], right [${m + 1}-${r}]`;

        for (let i = l; i <= r; i++) {
            d3.select(`#${arrObj[i].id} rect`).transition().duration(200).attr("fill", i <= m ? "var(--accent-yellow)" : "var(--accent-blue)");
        }
        await engine.sleep(runId, this);

        await this.mergeSort(arrObj, l, m, runId);
        await this.mergeSort(arrObj, m + 1, r, runId);
        await this.merge(arrObj, l, m, r, runId);
    }

    async merge(arrObj, l, m, r, runId) {
        document.getElementById('step-description').textContent = `Merging halves [${l}-${m}] and [${m + 1}-${r}]`;

        for (let i = l; i <= r; i++) {
            d3.select(`#${arrObj[i].id} rect`).transition().duration(200).attr("fill", "var(--accent-red)");
        }
        await engine.sleep(runId, this);

        let n1 = m - l + 1;
        let n2 = r - m;

        let L = new Array(n1);
        let R = new Array(n2);

        for (let i = 0; i < n1; i++) L[i] = arrObj[l + i];
        for (let j = 0; j < n2; j++) R[j] = arrObj[m + 1 + j];

        let i = 0, j = 0, k = l;

        while (i < n1 && j < n2) {
            d3.select(`#${L[i].id} rect`).transition().duration(100).attr("fill", "var(--accent-yellow)");
            d3.select(`#${R[j].id} rect`).transition().duration(100).attr("fill", "var(--accent-yellow)");
            await engine.sleep(runId, this);

            if (L[i].val <= R[j].val) {
                arrObj[k] = L[i];
                i++;
            } else {
                arrObj[k] = R[j];
                j++;
            }
            this.array = arrObj.map(o => o.val);
            d3.select(`#${arrObj[k].id} rect`).transition().duration(200).attr("fill", "var(--accent-green)");
            k++;
            await engine.sleep(runId, this);
        }

        while (i < n1) {
            arrObj[k] = L[i];
            this.array = arrObj.map(o => o.val);
            d3.select(`#${arrObj[k].id} rect`).transition().duration(200).attr("fill", "var(--accent-green)");
            i++; k++;
            await engine.sleep(runId, this);
        }

        while (j < n2) {
            arrObj[k] = R[j];
            this.array = arrObj.map(o => o.val);
            d3.select(`#${arrObj[k].id} rect`).transition().duration(200).attr("fill", "var(--accent-green)");
            j++; k++;
            await engine.sleep(runId, this);
        }

        const startX = engine.width / 2 - (this.array.length * 50) / 2;
        for (let idx = l; idx <= r; idx++) {
            const node = d3.select(`#${arrObj[idx].id}`);
            const targetX = startX + idx * 50;
            const currentY = parseFloat(node.attr("transform").split(',')[1].split(')')[0]);
            node.transition().duration(400).attr("transform", `translate(${targetX}, ${currentY})`);
        }
        await engine.sleep(runId, this);

        for (let idx = l; idx <= r; idx++) {
            d3.select(`#${arrObj[idx].id} rect`).transition().duration(200).attr("fill", "var(--bg-card)");
        }
    }
}

