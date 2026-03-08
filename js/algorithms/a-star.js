import { engine } from '../animation-engine.js';
import GreedyVisualizer from './greedy.js';

export default class AStarVisualizer extends GreedyVisualizer {

    async init() {
        await super.init(); // Important, missed this in a previous pass
    }

    renderSpecificControls(controls) {
        super.renderSpecificControls(controls);
        const runBtn = document.getElementById('graph-run');
        if (runBtn) runBtn.textContent = 'Run A* Search';

        // A* specific output label update
        const outputLabel = document.querySelector('#graph-run-controls label');
        if (outputLabel) outputLabel.textContent = 'Optimal Path (A*)';
    }

    updateInfo() {
        const expl = document.getElementById('algo-explanation');
        if (expl) expl.textContent = "A* Search computes f(n) = g(n) + h(n), where g is the exact cost from the start node and h is the heuristic estimated cost to the goal. It finds the shortest path optimally.";

        const pseudo = document.getElementById('algo-pseudocode');
        if (pseudo) pseudo.innerHTML = `<code>
A*(graph, start, goal):
  open_set = PriorityQueue()
  open_set.add(start, f=h(start))
  g_score[start] = 0
  
  while open_set is not empty:
    current = open_set.pop_lowest_f()
    if current == goal: return reconstruct_path(current)
    
    for each neighbor in adj(current):
      tentative_g = g_score[current] + weight(current, neighbor)
      if tentative_g < g_score[neighbor]:
        g_score[neighbor] = tentative_g
        f_score[neighbor] = tentative_g + h(neighbor)
        if neighbor not in open_set:
          open_set.add(neighbor, f_score)
        </code>`;

        const tc = document.getElementById('time-complexity');
        if (tc) tc.textContent = "Time: O(b^d)";

        const sc = document.getElementById('space-complexity');
        if (sc) sc.textContent = "Space: O(V)";
    }

    render() {
        super.render(); engine.recordState(this);
        // Add g and f labels
        this.nodes.forEach(n => {
            engine.svg.append("text")
                .attr("class", `f-label f-${n.id}`)
                .attr("x", n.x)
                .attr("y", n.y + 40)
                .attr("text-anchor", "middle")
                .attr("fill", "var(--text-main)")
                .attr("font-size", "12px")
                .text("");
        });
    }

    async resetColors() {
        await super.resetColors();
        d3.selectAll(".f-label").text("");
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
            const goalNode = 5;
            if (!this.nodes.find(n => n.id === startNode)) {
                window.showToast("Start node 0 not found", "error");
                return;
            }

            document.getElementById('bfs-output').textContent = "";

            this.openSet = [startNode];
            this.cameFrom = new Map();

            this.gScore = new Map();
            this.fScore = new Map();

            this.nodes.forEach(n => {
                this.gScore.set(n.id, Infinity);
                this.fScore.set(n.id, Infinity);
            });

            this.gScore.set(startNode, 0);
            this.fScore.set(startNode, this.nodes.find(n => n.id === startNode).h);

            const startF = this.fScore.get(startNode);
            d3.select(`.f-${startNode}`).text(`f=0+${startF}=${startF}`);
            d3.select(`#node-${startNode} circle`).attr("stroke", "var(--accent-yellow)").attr("stroke-width", 4);

            while (this.openSet.length > 0) {
                this.openSet.sort((a, b) => this.fScore.get(a) - this.fScore.get(b));
                let current = this.openSet.shift();

                d3.select(`#node-${current} circle`).transition().duration(200).attr("fill", "var(--bg-panel)");
                document.getElementById('step-description').textContent = `Pop Node ${current} with lowest f-score: ${this.fScore.get(current)}.`;
                await engine.sleep(runId, this);

                if (current === goalNode) {
                    document.getElementById('step-description').textContent = `Goal Node ${goalNode} Reached! Reconstructing Path.`;
                    window.showToast("Optimal Path Found", "success");

                    let path = [current];
                    while (this.cameFrom.has(current)) {
                        const prev = this.cameFrom.get(current);
                        d3.select(this.getEdgeId(prev, current)).transition().duration(400).attr("stroke", "var(--accent-green)").attr("stroke-width", 5);
                        d3.select(`#node-${current} circle`).transition().duration(400).attr("fill", "var(--accent-green)");
                        current = prev;
                        path.unshift(current);
                        await engine.sleep(runId, this);
                    }
                    d3.select(`#node-${startNode} circle`).transition().duration(400).attr("fill", "var(--accent-green)");
                    document.getElementById('bfs-output').textContent = path.join(" -> ");

                    // Pause after completion
                    engine.isPaused = true;
                    const playIcon = document.querySelector('#play-pause i');
                    if (playIcon) playIcon.className = 'fas fa-play';

                    return;
                }

                const neighbors = this.adjList.get(current) || [];

                for (const neighborObj of neighbors) {
                    const neighbor = neighborObj.node;
                    const weight = neighborObj.weight;

                    const edgeId = this.getEdgeId(current, neighbor);
                    if (edgeId) d3.select(edgeId).transition().duration(200).attr("stroke", "var(--accent-yellow)").attr("stroke-width", 4);

                    let tentative_gScore = this.gScore.get(current) + weight;
                    let h = this.nodes.find(n => n.id === neighbor).h;

                    document.getElementById('step-description').textContent = `Evaluating neighbor ${neighbor}. Tentative g=${tentative_gScore}, h=${h}`;
                    await engine.sleep(runId, this);

                    if (tentative_gScore < this.gScore.get(neighbor)) {
                        document.getElementById('step-description').textContent = `Found better path to ${neighbor}. Updating scores.`;

                        this.cameFrom.set(neighbor, current);
                        this.gScore.set(neighbor, tentative_gScore);
                        this.fScore.set(neighbor, tentative_gScore + h);

                        d3.select(`.f-${neighbor}`).text(`f=${tentative_gScore}+${h}=${this.fScore.get(neighbor)}`);
                        d3.select(`#node-${neighbor} circle`).transition().duration(200).attr("stroke", "var(--accent-yellow)").attr("stroke-width", 4);

                        if (!this.openSet.includes(neighbor)) {
                            this.openSet.push(neighbor);
                        }
                    } else {
                        document.getElementById('step-description').textContent = `Path to ${neighbor} uses worse g-score. Ignoring.`;
                    }

                    await engine.sleep(runId, this);
                    if (edgeId) d3.select(edgeId).transition().duration(200).attr("stroke", "var(--border-color)").attr("stroke-width", 2);
                }
                d3.select(`#node-${current} circle`).transition().duration(200).attr("fill", "var(--bg-card)").attr("stroke", "var(--accent-blue)").attr("stroke-dasharray", "4");
            }
            document.getElementById('step-description').textContent = "Goal not found. Graph disconnected.";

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

