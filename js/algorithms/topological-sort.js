import { engine } from '../animation-engine.js';
import GraphVisualizer from './bfs.js';

export default class TopologicalSortVisualizer extends GraphVisualizer {
    constructor() {
        super();
        this.isDirected = true;
    }

    renderSpecificControls(controls) {
        controls.innerHTML = `
            <div class="btn-group">
                <button id="graph-run" class="btn-primary">Run Topological Sort (Kahn's)</button>
            </div>
            <div class="input-group" style="margin-top: 15px; border-top: 1px solid var(--border-color); padding-top: 10px;">
                <label>Status</label>
                <div id="topo-output" style="color: var(--accent-green); font-weight: bold; font-size: 14px;"></div>
            </div>
        `;
        document.getElementById('graph-run').onclick = () => this.run();
    }

    async init() {
        this.nodes = [];
        this.edges = [];
        this.nodeCounter = 0;
        this.buildAdjList();
        this.render(); engine.recordState(this);
        this.updateInfo();
    }

    reset() {
        super.reset();
        d3.selectAll(".indegree-label").remove();
    }

    updateInfo() {
        const expl = document.getElementById('algo-explanation');
        if (expl) expl.textContent = "Topological Sort (Kahn's Algorithm) computes a linear ordering of vertices such that for every directed edge u -> v, vertex u comes before v in the ordering. It only works on Directed Acyclic Graphs (DAGs).";

        const pseudo = document.getElementById('algo-pseudocode');
        if (pseudo) pseudo.innerHTML = `<code>
indegree[v] = 0 for all v
for each edge(u, v): indegree[v]++
queue.enqueue(all v with indegree[v] == 0)

while queue not empty:
  u = queue.dequeue()
  order.append(u)
  for each neighbor v of u:
    indegree[v]--
    if indegree[v] == 0:
      queue.enqueue(v)
        </code>`;

        const tc = document.getElementById('time-complexity');
        if (tc) tc.textContent = "Time: O(V + E)";

        const sc = document.getElementById('space-complexity');
        if (sc) sc.textContent = "Space: O(V)";
    }

    async run() {
        const runId = engine.startNewRun();
        try {
            await this.resetColors();
            document.getElementById('topo-output').textContent = "";

            const inDegree = new Map();
            this.nodes.forEach(n => inDegree.set(n.id, 0));

            this.edges.forEach(e => {
                inDegree.set(e.target, inDegree.get(e.target) + 1);
            });

            const queue = [];
            this.nodes.forEach(n => {
                if (inDegree.get(n.id) === 0) {
                    queue.push(n.id);
                    d3.select(`#node-${n.id} circle`).attr("stroke", "var(--accent-yellow)").attr("stroke-width", 4);
                }

                d3.select(`#node-${n.id}`).append("text")
                    .attr("class", "indegree-label")
                    .attr("x", 0)
                    .attr("y", -30)
                    .attr("text-anchor", "middle")
                    .attr("fill", "var(--accent-red)")
                    .attr("font-size", "12px")
                    .text(`In:${inDegree.get(n.id)}`);
            });

            document.getElementById('step-description').textContent = "Computed Initial In-Degrees. Enqueuing nodes with In-Degree 0.";
            await engine.sleep(runId, this);

            const sortedOrder = [];
            let count = 0;

            while (queue.length > 0) {
                const u = queue.shift();
                sortedOrder.push(u);

                d3.select(`#node-${u} circle`).transition().duration(300).attr("fill", "var(--accent-green)");
                document.getElementById('step-description').textContent = `Dequeued Node ${u}. Adding to sorted order.`;
                document.getElementById('topo-output').textContent = `Order: ${sortedOrder.join(' -> ')}`;
                await engine.sleep(runId, this);

                const neighbors = this.adjList.get(u) || [];
                for (let neighborObj of neighbors) {
                    const v = neighborObj.node;

                    let edge = d3.select(`#edge-${u}-${v}`);
                    edge.transition().duration(200).attr("stroke", "var(--accent-red)").attr("stroke-width", 4);

                    inDegree.set(v, inDegree.get(v) - 1);
                    d3.select(`#node-${v} .indegree-label`).text(`In:${inDegree.get(v)}`);

                    document.getElementById('step-description').textContent = `Reducing In-Degree of Node ${v} to ${inDegree.get(v)}.`;
                    await engine.sleep(runId, this);

                    edge.style("opacity", 0.3);

                    if (inDegree.get(v) === 0) {
                        queue.push(v);
                        d3.select(`#node-${v} circle`).transition().duration(300).attr("stroke", "var(--accent-yellow)").attr("stroke-width", 4);
                        document.getElementById('step-description').textContent = `Node ${v} In-Degree is now 0. Enqueueing.`;
                        await engine.sleep(runId, this);
                    }
                }
                d3.select(`#node-${u} circle`).transition().duration(300).attr("stroke", "var(--border-color)").attr("stroke-width", 2).attr("fill", "var(--bg-card)").attr("opacity", 0.5);
                count++;
            }

            if (count !== this.nodes.length) {
                document.getElementById('step-description').textContent = "ERROR: Cycle Detected! Topological Sort is not possible on non-DAGs.";
            } else {
                document.getElementById('step-description').textContent = "Topological Sort Complete! All nodes processed.";
                document.getElementById('topo-output').textContent = `FINAL ORDER: ${sortedOrder.join(' -> ')}`;
            }

            d3.selectAll(".indegree-label").remove();

            // Pause after completion
            engine.isPaused = true;
            const playIcon = document.querySelector('#play-pause i');
            if (playIcon) playIcon.className = 'fas fa-play';

        } catch (e) {
            d3.selectAll(".indegree-label").remove();
            if (e.message === "Animation Cancelled") return;
            throw e;
        }
    }
}
