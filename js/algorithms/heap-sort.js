import { engine } from '../animation-engine.js';
import BubbleSortVisualizer from './bubble-sort.js'; // Reuse the bar rendering from bubble sort

export default class HeapSortVisualizer extends BubbleSortVisualizer {
    updateInfo() {
        const expl = document.getElementById('algo-explanation');
        if (expl) expl.textContent = "Heap Sort is a comparison-based sorting technique based on a Binary Heap data structure. It divides its input into a sorted and an unsorted region, and it iteratively shrinks the unsorted region by extracting the largest element and moving that to the sorted region.";

        const pseudo = document.getElementById('algo-pseudocode');
        if (pseudo) pseudo.innerHTML = `<code>
BuildMaxHeap(arr)
for i from n-1 down to 1:
  swap(arr[0], arr[i])
  heapifyDown(arr, 0, i)
        </code>`;

        const tc = document.getElementById('time-complexity');
        if (tc) tc.textContent = "Time: O(n log n)";

        const sc = document.getElementById('space-complexity');
        if (sc) sc.textContent = "Space: O(1)";
    }

    async sort() {
        const runId = engine.startNewRun();
        try {
            let n = this.array.length;
            let arrObj = this.array.map((val, idx) => ({ val, idx, id: `elem-${val}-${idx}` }));

            document.getElementById('step-description').textContent = "Step 1: Building Max Heap from array elements.";
            for (let i = Math.floor(n / 2) - 1; i >= 0; i--) {
                await this.heapifyDown(arrObj, n, i, runId);
            }

            document.getElementById('step-description').textContent = "Step 2: Extracting elements from heap to sort.";
            for (let i = n - 1; i > 0; i--) {
                document.getElementById('step-description').textContent = `Swapping Max (Root ${arrObj[0].val}) with end element (${arrObj[i].val})`;

                d3.select(`#${arrObj[0].id} rect`).transition().duration(200).attr("fill", "var(--accent-red)");
                d3.select(`#${arrObj[i].id} rect`).transition().duration(200).attr("fill", "var(--accent-red)");
                await engine.sleep(runId, this);

                await this.swapVisual(arrObj, 0, i, runId);

                d3.select(`#${arrObj[i].id} rect`).transition().duration(200).attr("fill", "var(--accent-green)").attr("stroke", "var(--accent-green)");

                document.getElementById('step-description').textContent = `Heapifying down the new root.`;
                await this.heapifyDown(arrObj, i, 0, runId);
            }

            d3.select(`#${arrObj[0].id} rect`).transition().duration(200).attr("fill", "var(--accent-green)").attr("stroke", "var(--accent-green)");
            document.getElementById('step-description').textContent = "Array is fully sorted via Heap Sort!";

            // Pause after completion
            engine.isPaused = true;
            const playIcon = document.querySelector('#play-pause i');
            if (playIcon) playIcon.className = 'fas fa-play';

        } catch (e) {
            if (e.message === "Animation Cancelled") return;
            throw e;
        }
    }

    async heapifyDown(arrObj, n, i, runId) {
        let largest = i;
        let l = 2 * i + 1;
        let r = 2 * i + 2;

        if (l < n && arrObj[l].val > arrObj[largest].val) largest = l;
        if (r < n && arrObj[r].val > arrObj[largest].val) largest = r;

        if (largest !== i) {
            d3.select(`#${arrObj[i].id} rect`).transition().duration(200).attr("fill", "var(--accent-yellow)");
            d3.select(`#${arrObj[largest].id} rect`).transition().duration(200).attr("fill", "var(--accent-yellow)");
            await engine.sleep(runId, this);

            await this.swapVisual(arrObj, i, largest, runId);

            d3.select(`#${arrObj[i].id} rect`).transition().duration(200).attr("fill", "var(--bg-card)");
            d3.select(`#${arrObj[largest].id} rect`).transition().duration(200).attr("fill", "var(--bg-card)");

            await this.heapifyDown(arrObj, n, largest, runId);
        }
    }

    async swapVisual(arrObj, i, j, runId) {
        const g1 = d3.select(`#${arrObj[i].id}`);
        const g2 = d3.select(`#${arrObj[j].id}`);

        const p1 = g1.attr("transform");
        const p2 = g2.attr("transform");

        const matchX1 = parseFloat(p1.split(',')[0].split('(')[1]);
        const matchX2 = parseFloat(p2.split(',')[0].split('(')[1]);

        let newTransform1 = p1.replace(matchX1, matchX2);
        let newTransform2 = p2.replace(matchX2, matchX1);

        g1.transition().duration(400).attr("transform", newTransform1);
        g2.transition().duration(400).attr("transform", newTransform2);
        await engine.sleep(runId, this);

        let temp = arrObj[i];
        arrObj[i] = arrObj[j];
        arrObj[j] = temp;
        this.array = arrObj.map(o => o.val);
    }
}

