import { engine } from '../animation-engine.js';

export default class GraphVisualizer {
    constructor() {
        this.nodes = [];
        this.edges = [];
        this.adjList = new Map();
        this.nodeCounter = 0;
        this.isWeighted = false;
        this.isDirected = false;

        this.isEditing = false;
        this.selectedNode = null;
        this.output = []; // For history persistence

        this.setupControls();
    }

    setupControls() {
        const controls = document.getElementById('algo-controls');
        this.renderSpecificControls(controls);
    }

    renderSpecificControls(controls) {
        controls.innerHTML = `
            <div class="control-row">
                <div class="input-group">
                    <label>Node ID</label>
                    <input type="text" id="node-id-manual" placeholder="e.g. 7" style="width: 80px;">
                </div>
                <button id="btn-add-node" class="btn-primary" style="margin-top: 20px;">Add Node</button>
            </div>

            <div class="control-row" style="margin-top: 15px; border-top: 1px solid var(--border-color); padding-top: 15px;">
                <div class="input-group" style="width: 100%;">
                    <label>Add Edge (From - To)</label>
                    <div style="display: flex; gap: 8px;">
                        <input type="text" id="edge-from-manual" placeholder="From" style="flex: 1;">
                        <input type="text" id="edge-to-manual" placeholder="To" style="flex: 1;">
                        <input type="number" id="edge-weight-manual" value="1" placeholder="W" style="width: 50px;">
                    </div>
                </div>
            </div>
            <button id="btn-add-edge" class="btn-primary" style="width: 100%; margin-top: 10px;">Connect Nodes</button>

            <div class="btn-group" style="margin-top: 20px; border-top: 1px solid var(--border-color); padding-top: 15px;">
                <button id="graph-run" class="btn-primary" style="flex: 2;">Run Algorithm</button>
                <button id="graph-clear" class="btn-danger-outline" style="flex: 1;">Clear</button>
            </div>

            <div class="input-group" style="margin-top: 15px;">
                <label>Traversal Output</label>
                <div id="bfs-output" style="color: var(--accent-green); font-weight: bold; font-size: 14px; word-break: break-all; min-height: 20px;"></div>
            </div>
            
            <p style="font-size: 0.75rem; color: var(--text-dim); margin-top: 15px; text-align: center;">
                💡 You can also <b>click</b> empty space to add nodes or <b>connect</b> two nodes by clicking them.
            </p>
        `;

        // Action Handlers
        document.getElementById('btn-add-node').onclick = () => {
            const id = document.getElementById('node-id-manual').value.trim();
            if (id) {
                this.addNodeAtCenter(id);
                document.getElementById('node-id-manual').value = '';
            } else {
                window.showToast("Please enter a Node ID", "warning");
            }
        };

        document.getElementById('btn-add-edge').onclick = () => {
            const from = document.getElementById('edge-from-manual').value.trim();
            const to = document.getElementById('edge-to-manual').value.trim();
            const weight = parseInt(document.getElementById('edge-weight-manual').value) || 1;
            if (from && to) {
                this.addEdgeManual(from, to, weight);
                document.getElementById('edge-from-manual').value = '';
                document.getElementById('edge-to-manual').value = '';
            } else {
                window.showToast("Please enter both IDs", "warning");
            }
        };

        document.getElementById('graph-run').onclick = () => this.run();
        document.getElementById('graph-clear').onclick = () => {
            this.nodes = [];
            this.edges = [];
            this.nodeCounter = 0;
            this.adjList.clear();
            this.render();
            engine.recordState(this);
            window.showToast("Graph Cleared", "info");
        };

        // Standard behavior: clicking canvas still adds nodes
        this.isEditing = true;
    }

    async init() {
        this.nodes = [];
        this.edges = [];
        this.nodeCounter = 0;
        this.setSampleData();
        this.buildAdjList();
        this.render(); engine.recordState(this);
        this.updateInfo();
    }

    setSampleData() {
        // Default sample graph
        this.nodes = [
            { id: 0, x: 100, y: 100, h: 10 },
            { id: 1, x: 300, y: 100, h: 8 },
            { id: 2, x: 100, y: 300, h: 5 },
            { id: 3, x: 300, y: 300, h: d3.select("#main-svg").node().getBoundingClientRect().height / 2 },
            { id: 4, x: 500, y: 100, h: 3 },
            { id: 5, x: 500, y: 300, h: 0 }
        ];

        // Adjust y if needed based on height
        const height = d3.select("#main-svg").node().getBoundingClientRect().height;
        if (height > 0) {
            this.nodes.forEach(n => {
                if (n.y > height) n.y = height - 50;
            });
        }

        this.edges = [
            { source: 0, target: 1, weight: 4 },
            { source: 0, target: 2, weight: 2 },
            { source: 1, target: 2, weight: 5 },
            { source: 1, target: 4, weight: 10 },
            { source: 2, target: 3, weight: 3 },
            { source: 3, target: 5, weight: 1 },
            { source: 4, target: 5, weight: 5 }
        ];
        this.nodeCounter = 6;
    }

    reset() {
        this.resetColors();
        this.render(); engine.recordState(this);
        document.getElementById('step-description').textContent = "Traversal reset. Ready to run.";
        document.getElementById('bfs-output').textContent = "";
    }

    buildAdjList() {
        this.adjList.clear();
        this.nodes.forEach(n => this.adjList.set(n.id, []));
        this.edges.forEach(e => {
            this.adjList.get(e.source).push({ node: e.target, weight: e.weight || 1 });
            if (!this.isDirected) {
                this.adjList.get(e.target).push({ node: e.source, weight: e.weight || 1 });
            }
        });
    }

    updateInfo() {
        const expl = document.getElementById('algo-explanation');
        if (expl) expl.textContent = "Breadth-First Search (BFS) is an algorithm for traversing or searching tree or graph data structures. It starts at a source node and explores all neighbor nodes at the present depth prior to moving on to the nodes at the next depth level.";

        const pseudo = document.getElementById('algo-pseudocode');
        if (pseudo) pseudo.innerHTML = `<code>
BFS(graph, startNode):
  let Q be a queue
  let V be a visited set
  Q.enqueue(startNode)
  V.add(startNode)
  
  while Q is not empty:
    v = Q.dequeue()
    for all neighbors w of v:
      if w is not in V:
        V.add(w)
        Q.enqueue(w)
        </code>`;

        const tc = document.getElementById('time-complexity');
        if (tc) tc.textContent = "Time: O(V + E)";

        const sc = document.getElementById('space-complexity');
        if (sc) sc.textContent = "Space: O(V)";
    }

    render() {
        engine.clear();

        if (this.isDirected && !document.getElementById("graph-arrowhead")) {
            engine.svg.append("defs").append("marker")
                .attr("id", "graph-arrowhead")
                .attr("viewBox", "0 -5 10 10")
                .attr("refX", 25)
                .attr("refY", 0)
                .attr("orient", "auto")
                .attr("markerWidth", 6)
                .attr("markerHeight", 6)
                .append("path")
                .attr("d", "M 0,-5 L 10,0 L 0,5")
                .attr("fill", "var(--border-color)");
        }

        this.edges.forEach(e => {
            const source = this.nodes.find(n => n.id === e.source);
            const target = this.nodes.find(n => n.id === e.target);

            const line = engine.svg.append("line")
                .attr("id", `edge-${e.source}-${e.target}`)
                .attr("class", "graph-edge")
                .attr("x1", source.x).attr("y1", source.y)
                .attr("x2", target.x).attr("y2", target.y)
                .attr("stroke", "var(--border-color)")
                .attr("stroke-width", 2);

            if (this.isDirected) {
                line.attr("marker-end", "url(#graph-arrowhead)");
            }

            if (this.isWeighted) {
                const midX = (source.x + target.x) / 2;
                const midY = (source.y + target.y) / 2;
                engine.svg.append("text")
                    .attr("x", midX)
                    .attr("y", midY - 5)
                    .attr("class", "edge-weight-label")
                    .attr("text-anchor", "middle")
                    .attr("fill", "var(--accent-yellow)")
                    .attr("font-size", "14px")
                    .attr("font-weight", "bold")
                    .text(e.weight);
            }
        });

        this.nodes.forEach(n => {
            const group = engine.svg.append("g")
                .attr("id", `node-${n.id}`)
                .attr("class", "graph-node")
                .attr("transform", `translate(${n.x}, ${n.y})`);

            const isSelected = this.selectedNode && this.selectedNode.id === n.id;

            group.append("circle")
                .attr("r", 20)
                .attr("fill", isSelected ? "var(--accent-blue)" : "var(--bg-card)")
                .attr("stroke", isSelected ? "var(--accent-yellow)" : "var(--accent-blue)")
                .attr("stroke-width", isSelected ? 4 : 2);

            group.append("text")
                .attr("text-anchor", "middle")
                .attr("dy", ".35em")
                .attr("fill", isSelected ? "#fff" : "var(--text-main)")
                .text(n.id);

            if (this.isEditing) {
                group.on("click", (event) => {
                    event.stopPropagation();
                    this.handleNodeClick(n);
                });
            }
        });

        if (this.isEditing) {
            engine.svg.on("click", (event) => {
                const [x, y] = d3.pointer(event);
                this.addNode(x, y);
            });
        } else {
            engine.svg.on("click", null);
        }
    }

    addNode(x, y) {
        if (!this.isEditing) return;
        this.nodes.push({
            id: this.nodeCounter++,
            x: x,
            y: y,
            h: 0
        });
        this.buildAdjList();
        this.render();
        engine.recordState(this);
    }

    handleNodeClick(node) {
        if (!this.isEditing) return;

        if (this.selectedNode === null) {
            this.selectedNode = node;
            this.render();
        } else if (this.selectedNode.id === node.id) {
            this.selectedNode = null;
            this.render();
        } else {
            // Add Edge
            const u = this.selectedNode.id;
            const v = node.id;
            const weight = parseInt(document.getElementById('edge-weight')?.value) || 1;

            // Check if edge exists
            const exists = this.edges.some(e => (e.source === u && e.target === v) || (!this.isDirected && e.source === v && e.target === u));
            if (!exists) {
                this.edges.push({ source: u, target: v, weight: weight });
                this.buildAdjList();
                window.showToast(`Edge ${u}-${v} added`, "success");
            }
            this.selectedNode = null;
            this.render();
            engine.recordState(this);
        }
    }

    async resetColors() {
        d3.selectAll(".graph-node circle").transition().duration(200).attr("fill", "var(--bg-card)").attr("stroke", "var(--accent-blue)").attr("stroke-width", 2);
        d3.selectAll(".graph-edge").transition().duration(200).attr("stroke", "var(--border-color)").attr("stroke-width", 2);
    }

    getEdgeId(u, v) {
        if (this.isDirected || d3.select(`#edge-${u}-${v}`).node()) return `#edge-${u}-${v}`;
        if (d3.select(`#edge-${v}-${u}`).node()) return `#edge-${v}-${u}`;
        return null;
    }

    async run() {
        if (this.nodes.length === 0) {
            window.showToast("Add some nodes first!", "warning");
            return;
        }

        const runId = engine.startNewRun();
        try {
            await this.resetColors();
            const startNode = this.nodes[0].id; // Use first node as default

            document.getElementById('bfs-output').textContent = "";
            document.getElementById('step-description').textContent = `Starting BFS from Node ${startNode}.`;

            this.output = [];
            const queue = [startNode];
            const visited = new Set([startNode]);

            d3.select(`#node-${startNode} circle`).attr("stroke", "var(--accent-yellow)").attr("stroke-width", 4);
            await engine.sleep(runId, this);

            while (queue.length > 0) {
                const current = queue.shift();

                d3.select(`#node-${current} circle`).transition().duration(200).attr("fill", "var(--accent-green)");
                this.output.push(current);
                document.getElementById('bfs-output').textContent = this.output.join(" -> ");
                document.getElementById('step-description').textContent = `Visiting Node ${current}. Exploring neighbors.`;
                await engine.sleep(runId, this);

                const neighbors = this.adjList.get(current) || [];

                for (const neighborObj of neighbors) {
                    const neighbor = neighborObj.node;

                    const edgeId = this.getEdgeId(current, neighbor);
                    if (edgeId) d3.select(edgeId).transition().duration(200).attr("stroke", "var(--accent-yellow)").attr("stroke-width", 4);

                    if (!visited.has(neighbor)) {
                        document.getElementById('step-description').textContent = `Neighbor ${neighbor} discovered. Enqueueing.`;
                        visited.add(neighbor);
                        queue.push(neighbor);
                        d3.select(`#node-${neighbor} circle`).transition().duration(200).attr("stroke", "var(--accent-yellow)").attr("stroke-width", 4);
                        await engine.sleep(runId, this);
                    } else {
                        document.getElementById('step-description').textContent = `Neighbor ${neighbor} already visited.`;
                        await engine.sleep(runId, this);
                    }
                    if (edgeId) d3.select(edgeId).transition().duration(200).attr("stroke", "var(--border-color)").attr("stroke-width", 2);
                }
            }
            document.getElementById('step-description').textContent = "BFS Traversal Complete.";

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
