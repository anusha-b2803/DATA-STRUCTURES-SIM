import { engine } from '../animation-engine.js';
import BubbleSortVisualizer from './bubble-sort.js';

export default class InsertionSortVisualizer extends BubbleSortVisualizer {
    updateInfo() {
        const expl = document.getElementById('algo-explanation');
        if (expl) expl.textContent = "Insertion sort builds the final sorted array one item at a time. It iterates, consuming one input element each repetition, and grows a sorted output list.";

        const pseudo = document.getElementById('algo-pseudocode');
        if (pseudo) pseudo.innerHTML = `<code>
for i from 1 to n:
  key = arr[i]
  j = i - 1
  while j >= 0 and arr[j] > key:
    arr[j + 1] = arr[j]
    j = j - 1
  arr[j + 1] = key
        </code>`;

        const tc = document.getElementById('time-complexity');
        if (tc) tc.textContent = "Time: O(n²)";

        const sc = document.getElementById('space-complexity');
        if (sc) sc.textContent = "Space: O(1)";
    }

    async sort() {
        const runId = engine.startNewRun();
        try {
            let n = this.array.length;
            let arrObj = this.array.map((val, idx) => ({ val, idx, id: `elem-${val}-${idx}` }));

            d3.select(`#${arrObj[0].id} rect`).transition().duration(200).attr("fill", "var(--accent-green)").attr("stroke", "var(--accent-green)");

            for (let i = 1; i < n; i++) {
                let key = arrObj[i];

                const keyNode = d3.select(`#${key.id} rect`);
                keyNode.transition().duration(300).attr("fill", "var(--accent-blue)");

                const keyGroup = d3.select(`#${key.id}`);
                const kp = keyGroup.attr("transform");
                keyGroup.transition().duration(300).attr("transform", kp.replace(/translate\(([^,]+),\s*([^)]+)\)/, (m, x, y) => `translate(${x},${parseFloat(y) - 50})`));

                document.getElementById('step-description').textContent = `Selected key: ${key.val}`;
                await engine.sleep(runId, this);

                let j = i - 1;
                while (j >= 0) {
                    d3.select(`#${arrObj[j].id} rect`).transition().duration(200).attr("fill", "var(--accent-yellow)");
                    document.getElementById('step-description').textContent = `Comparing ${key.val} with ${arrObj[j].val}`;
                    await engine.sleep(runId, this);

                    if (arrObj[j].val > key.val) {
                        document.getElementById('step-description').textContent = `${arrObj[j].val} > ${key.val}, shifting ${arrObj[j].val} right.`;

                        const groupJ = d3.select(`#${arrObj[j].id}`);
                        const jp = groupJ.attr("transform");
                        const jx = parseFloat(jp.split(',')[0].split('(')[1]);
                        groupJ.transition().duration(400).attr("transform", jp.replace(jx, jx + 50));

                        arrObj[j + 1] = arrObj[j];
                        this.array = arrObj.map(o => o.val);
                        d3.select(`#${arrObj[j + 1].id} rect`).transition().duration(200).attr("fill", "var(--accent-green)");

                        j--;
                        await engine.sleep(runId, this);
                    } else {
                        d3.select(`#${arrObj[j].id} rect`).transition().duration(200).attr("fill", "var(--accent-green)");
                        break;
                    }
                }
                arrObj[j + 1] = key;
                this.array = arrObj.map(o => o.val);

                document.getElementById('step-description').textContent = `Inserting ${key.val} into correct position.`;
                const finalKX = (engine.width / 2 - (n * 50) / 2) + ((j + 1) * 50);
                const originalY = parseFloat(kp.split(',')[1].split(')')[0]);

                keyGroup.transition().duration(400).attr("transform", `translate(${finalKX}, ${originalY})`);
                keyNode.transition().duration(200).attr("fill", "var(--accent-green)").attr("stroke", "var(--accent-green)");
                await engine.sleep(runId, this);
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

