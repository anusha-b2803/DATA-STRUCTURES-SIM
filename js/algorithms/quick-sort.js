import { engine } from '../animation-engine.js';
import BubbleSortVisualizer from './bubble-sort.js';

export default class QuickSortVisualizer extends BubbleSortVisualizer {
    updateInfo() {
        const expl = document.getElementById('algo-explanation');
        if (expl) expl.textContent = "Quick Sort is a Divide and Conquer algorithm. It picks an element as a pivot and partitions the given array around the picked pivot.";

        const pseudo = document.getElementById('algo-pseudocode');
        if (pseudo) pseudo.innerHTML = `<code>
QuickSort(arr, low, high):
  if low < high:
    pi = Partition(arr, low, high)
    QuickSort(arr, low, pi - 1)
    QuickSort(arr, pi + 1, high)

Partition(arr, low, high):
  pivot = arr[high]
  i = low - 1
  for j from low to high - 1:
    if arr[j] < pivot:
      i++
      swap(arr[i], arr[j])
  swap(arr[i + 1], arr[high])
  return i + 1
        </code>`;

        const tc = document.getElementById('time-complexity');
        if (tc) tc.textContent = "Time: O(n log n)";

        const sc = document.getElementById('space-complexity');
        if (sc) sc.textContent = "Space: O(log n)";
    }

    async sort() {
        const runId = engine.startNewRun();
        try {
            let n = this.array.length;
            let arrObj = this.array.map((val, idx) => ({ val, idx, id: `elem-${val}-${idx}` }));

            await this.quickSort(arrObj, 0, n - 1, runId);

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

    async quickSort(arrObj, low, high, runId) {
        if (low < high) {
            let pi = await this.partition(arrObj, low, high, runId);
            d3.select(`#${arrObj[pi].id} rect`).transition().duration(200).attr("fill", "var(--accent-green)");

            await this.quickSort(arrObj, low, pi - 1, runId);
            await this.quickSort(arrObj, pi + 1, high, runId);
        } else if (low === high) {
            d3.select(`#${arrObj[low].id} rect`).transition().duration(200).attr("fill", "var(--accent-green)");
        }
    }

    async partition(arrObj, low, high, runId) {
        let pivot = arrObj[high];
        document.getElementById('step-description').textContent = `Selected pivot: ${pivot.val}`;
        d3.select(`#${pivot.id} rect`).transition().duration(200).attr("fill", "var(--accent-red)");
        await engine.sleep(runId, this);

        let i = low - 1;

        for (let j = low; j <= high - 1; j++) {
            d3.select(`#${arrObj[j].id} rect`).transition().duration(200).attr("fill", "var(--accent-yellow)");
            document.getElementById('step-description').textContent = `Comparing ${arrObj[j].val} with pivot ${pivot.val}`;
            await engine.sleep(runId, this);

            if (arrObj[j].val < pivot.val) {
                i++;
                if (i !== j) {
                    document.getElementById('step-description').textContent = `${arrObj[j].val} < ${pivot.val}. Swapping with ${arrObj[i].val} (smaller pool)`;
                    await this.swapVisual(arrObj, i, j, runId);
                }
            } else {
                d3.select(`#${arrObj[j].id} rect`).transition().duration(200).attr("fill", "var(--accent-blue)");
            }
        }

        document.getElementById('step-description').textContent = `Placing pivot ${pivot.val} into its correct sorted position.`;
        await this.swapVisual(arrObj, i + 1, high, runId);

        for (let k = low; k <= high; k++) {
            if (k !== i + 1) d3.select(`#${arrObj[k].id} rect`).transition().duration(200).attr("fill", "var(--bg-card)");
        }

        return i + 1;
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

