import { engine } from '../animation-engine.js';
import GraphVisualizer from './bfs.js'; // Extend BFS for base graph drawing

export default class GreedyVisualizer extends GraphVisualizer {
    constructor() {
        super();
        this.isWeighted = true;
    }

    renderSpecificControls(controls) {
        super.renderSpecificControls(controls);
        const runBtn = document.getElementById('graph-run');
        if (runBtn) runBtn.textContent = 'Run Greedy Best-First';

        // Greedy specific output label update
        const outputLabel = document.querySelector('#graph-run-controls label');
        if (outputLabel) outputLabel.textContent = 'Exploration Order (Greedy)';
    }

    async init() {
        this.nodes = [];
        this.edges = [];
        this.nodeCounter = 0;
        this.buildAdjList();
        this.render(); engine.recordState(this);
        this.updateInfo();
    }

    updateInfo() {
        const expl = document.getElementById('algo-explanation');
        if (expl) expl.textContent = "Greedy Best-First Search is an informed search algorithm that uses an evaluation function f(n) = h(n) (Heuristic) to determine which node to explore next, always expanding the node that is estimated to be closest to the goal.";

        const pseudo = document.getElementById('algo-pseudocode');
        if (pseudo) pseudo.innerHTML = `<code>
Greedy(graph, start, goal):
  open_set = PriorityQueue()
  open_set.add(start, priority=h(start))
  
  while open_set is not empty:
    current = open_set.pop_lowest_priority()
    if current == goal: return success
    
    for each neighbor of current:
      if neighbor not visited:
        visited.add(neighbor)
        open_set.add(neighbor, priority=h(neighbor))
        </code>`;

        const tc = document.getElementById('time-complexity');
        if (tc) tc.textContent = "Time: O(b^m)";

        const sc = document.getElementById('space-complexity');
        if (sc) sc.textContent = "Space: O(b^m)";
    }

    render() {
        super.render(); engine.recordState(this);
        // Add Heuristic Labels
        this.nodes.forEach(n => {
            engine.svg.append("text")
                .attr("class", "heuristic-label")
                .attr("x", n.x)
                .attr("y", n.y - 30)
                .attr("text-anchor", "middle")
                .attr("fill", "var(--accent-red)")
                .attr("font-size", "12px")
                .text(`h=${n.h}`);
        });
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
            this.closedSet = new Set();
            this.output = [];

            d3.select(`#node-${startNode} circle`).attr("stroke", "var(--accent-yellow)").attr("stroke-width", 4);

            while (this.openSet.length > 0) {
                this.openSet.sort((a, b) => this.nodes.find(n => n.id === a).h - this.nodes.find(n => n.id === b).h);

                let current = this.openSet.shift();
                this.closedSet.add(current);
                this.output.push(current);

                d3.select(`#node-${current} circle`).transition().duration(200).attr("fill", "var(--accent-green)");
                document.getElementById('bfs-output').textContent = this.output.join(" -> ");
                document.getElementById('step-description').textContent = `Pop Node ${current} (h=${this.nodes.find(n => n.id === current).h}) from Priority Queue.`;
                await engine.sleep(runId, this);

                if (current === goalNode) {
                    document.getElementById('step-description').textContent = `Goal Node ${goalNode} Reached!`;
                    window.showToast("Goal Reached", "success");

                    // Pause after completion
                    engine.isPaused = true;
                    const playIcon = document.querySelector('#play-pause i');
                    if (playIcon) playIcon.className = 'fas fa-play';

                    return;
                }

                const neighbors = this.adjList.get(current) || [];

                for (const neighborObj of neighbors) {
                    const neighbor = neighborObj.node;

                    if (!this.closedSet.has(neighbor) && !this.openSet.includes(neighbor)) {
                        document.getElementById('step-description').textContent = `Discovering Node ${neighbor} (h=${this.nodes.find(n => n.id === neighbor).h})`;

                        const edgeId = this.getEdgeId(current, neighbor);
                        if (edgeId) d3.select(edgeId).transition().duration(200).attr("stroke", "var(--accent-yellow)").attr("stroke-width", 4);

                        this.openSet.push(neighbor);
                        d3.select(`#node-${neighbor} circle`).transition().duration(200).attr("stroke", "var(--accent-yellow)").attr("stroke-width", 4);

                        await engine.sleep(runId, this);
                        if (edgeId) d3.select(edgeId).transition().duration(200).attr("stroke", "var(--border-color)").attr("stroke-width", 2);
                    }
                }
            }
            document.getElementById('step-description').textContent = "Goal not found.";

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

