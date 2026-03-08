import { engine } from '../animation-engine.js';
import BubbleSortVisualizer from './bubble-sort.js'; // Extend to reuse bar rendering

export default class SelectionSortVisualizer extends BubbleSortVisualizer {
    updateInfo() {
        const expl = document.getElementById('algo-explanation');
        if (expl) expl.textContent = "Selection Sort divides the input into a sorted and an unsorted region. It repeatedly selects the smallest element from the unsorted region and swaps it with the leftmost unsorted element.";

        const pseudo = document.getElementById('algo-pseudocode');
        if (pseudo) pseudo.innerHTML = `<code>
for i from 0 to n-1:
  min_idx = i
  for j from i+1 to n:
    if arr[j] < arr[min_idx]:
      min_idx = j
  swap(arr[i], arr[min_idx])
        </code>`;

        const tc = document.getElementById('time-complexity');
        if (tc) tc.textContent = "O(n²)";

        const sc = document.getElementById('space-complexity');
        if (sc) sc.textContent = "O(1)";
    }

    async sort() {
        const runId = engine.startNewRun();
        try {
            let n = this.array.length;
            let arrObj = this.array.map((val, idx) => ({ val, idx, id: `elem-${val}-${idx}` }));

            for (let i = 0; i < n; i++) {
                let min_idx = i;
                d3.select(`#${arrObj[min_idx].id} rect`).transition().duration(200).attr("fill", "var(--accent-blue)");
                document.getElementById('step-description').textContent = `Setting current min as ${arrObj[min_idx].val}`;
                await engine.sleep(runId, this);

                for (let j = i + 1; j < n; j++) {
                    d3.select(`#${arrObj[j].id} rect`).transition().duration(200).attr("fill", "var(--accent-yellow)");
                    document.getElementById('step-description').textContent = `Comparing ${arrObj[j].val} with min ${arrObj[min_idx].val}`;
                    await engine.sleep(runId, this);

                    if (arrObj[j].val < arrObj[min_idx].val) {
                        d3.select(`#${arrObj[min_idx].id} rect`).transition().duration(200).attr("fill", "var(--bg-card)"); // Unmark old min
                        min_idx = j;
                        d3.select(`#${arrObj[min_idx].id} rect`).transition().duration(200).attr("fill", "var(--accent-red)"); // Mark new min
                        document.getElementById('step-description').textContent = `New min found: ${arrObj[min_idx].val}`;
                        await engine.sleep(runId, this);
                    } else {
                        d3.select(`#${arrObj[j].id} rect`).transition().duration(200).attr("fill", "var(--bg-card)");
                    }
                }

                if (min_idx !== i) {
                    document.getElementById('step-description').textContent = `Swapping ${arrObj[i].val} and ${arrObj[min_idx].val}`;

                    const g1 = d3.select(`#${arrObj[i].id}`);
                    const g2 = d3.select(`#${arrObj[min_idx].id}`);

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
                    arrObj[i] = arrObj[min_idx];
                    arrObj[min_idx] = temp;
                    this.array = arrObj.map(o => o.val);
                }

                d3.select(`#${arrObj[i].id} rect`).transition().duration(200).attr("fill", "var(--accent-green)").attr("stroke", "var(--accent-green)");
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
}

