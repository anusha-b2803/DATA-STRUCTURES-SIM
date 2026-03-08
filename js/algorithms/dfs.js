import { engine } from '../animation-engine.js';
import GraphVisualizer from './bfs.js'; // Extend BFS implementation for base Graph drawing

export default class DFSVisualizer extends GraphVisualizer {
    renderSpecificControls(controls) {
        super.renderSpecificControls(controls);
        const runBtn = document.getElementById('graph-run');
        if (runBtn) runBtn.textContent = 'Run DFS';
    }

    updateInfo() {
        const expl = document.getElementById('algo-explanation');
        if (expl) expl.textContent = "Depth-First Search (DFS) is an algorithm for traversing or searching tree or graph data structures. The algorithm starts at the root node and explores as far as possible along each branch before backtracking.";

        const pseudo = document.getElementById('algo-pseudocode');
        if (pseudo) pseudo.innerHTML = `<code>
DFS(graph, v, visited):
  visited.add(v)
  for all neighbors w of v:
    if w is not in visited:
      DFS(graph, w, visited)
        </code>`;

        const tc = document.getElementById('time-complexity');
        if (tc) tc.textContent = "Time: O(V + E)";

        const sc = document.getElementById('space-complexity');
        if (sc) sc.textContent = "Space: O(V)";
    }

    async run() {
        if (this.nodes.length === 0) {
            window.showToast("Add some nodes first!", "warning");
            return;
        }

        const runId = engine.startNewRun();
        try {
            await this.resetColors();
            const startNode = 0;
            if (!this.nodes.find(n => n.id === startNode)) {
                window.showToast("Start node 0 not found", "error");
                return;
            }

            document.getElementById('bfs-output').textContent = "";
            document.getElementById('step-description').textContent = `Starting DFS from Node ${startNode}.`;

            this.visited = new Set();
            this.output = [];

            await this.dfsRecursive(startNode, this.visited, this.output, runId);

            document.getElementById('step-description').textContent = "DFS Traversal Complete.";

            // Pause after completion
            engine.isPaused = true;
            const playIcon = document.querySelector('#play-pause i');
            if (playIcon) playIcon.className = 'fas fa-play';

        } catch (e) {
            if (e.message === "Animation Cancelled") return;
            throw e;
        }
    }

    async dfsRecursive(current, visited, output, runId) {
        visited.add(current);
        output.push(current);
        document.getElementById('bfs-output').textContent = output.join(" -> ");

        d3.select(`#node-${current} circle`).transition().duration(200).attr("fill", "var(--accent-green)").attr("stroke", "var(--accent-green)");
        document.getElementById('step-description').textContent = `Visiting Node ${current}. Exploring deepest paths...`;
        await engine.sleep(runId, this);

        const neighbors = this.adjList.get(current) || [];

        for (const neighborObj of neighbors) {
            const neighbor = neighborObj.node;

            const edgeId = this.getEdgeId(current, neighbor);
            if (edgeId) d3.select(edgeId).transition().duration(200).attr("stroke", "var(--accent-red)").attr("stroke-width", 4);

            if (!visited.has(neighbor)) {
                document.getElementById('step-description').textContent = `Recursively calling DFS for unvisited neighbor ${neighbor}`;
                await engine.sleep(runId, this);

                await this.dfsRecursive(neighbor, visited, output, runId);

                document.getElementById('step-description').textContent = `Backtracking to Node ${current}`;
                if (edgeId) d3.select(edgeId).transition().duration(200).attr("stroke", "var(--accent-blue)").attr("stroke-width", 3);
                await engine.sleep(runId, this);
            } else {
                document.getElementById('step-description').textContent = `Neighbor ${neighbor} already visited.`;
                if (edgeId) d3.select(edgeId).transition().duration(200).attr("stroke", "var(--border-color)").attr("stroke-width", 2);
                await engine.sleep(runId, this);
            }
        }

        // Mark as fully explored (backtracked)
        d3.select(`#node-${current} circle`).transition().duration(200).attr("fill", "var(--bg-card)").attr("stroke", "var(--accent-blue)").attr("stroke-dasharray", "4");
    }
}

