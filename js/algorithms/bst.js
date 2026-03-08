import { engine } from '../animation-engine.js';

class TreeNode {
    constructor(val) {
        this.val = val;
        this.left = null;
        this.right = null;
        this.x = 0;
        this.y = 0;
        this.id = Math.random().toString(36).substr(2, 9);
    }
}

export default class BSTVisualizer {
    constructor() {
        this.root = null;
        this.setupControls();
    }

    setupControls() {
        const controls = document.getElementById('algo-controls');
        controls.innerHTML = `
            <div class="control-row">
                <div class="input-group">
                    <label>Value</label>
                    <input type="number" id="bst-val" placeholder="e.g. 50">
                </div>
            </div>
            <div class="btn-group">
                <button id="bst-insert" class="btn-primary">Insert</button>
                <button id="bst-delete" class="btn-danger">Delete</button>
                <button id="bst-search" class="btn-info">Search</button>
            </div>
        `;

        document.getElementById('bst-insert').onclick = () => this.insertEntry();
        document.getElementById('bst-delete').onclick = () => this.deleteEntry();
        document.getElementById('bst-search').onclick = () => this.searchEntry();
    }

    async init() {
        this.root = null;
        this.calculatePositions();
        this.render(); engine.recordState(this);
        this.updateInfo();
    }

    reset() {
        this.render(); engine.recordState(this);
        document.getElementById('step-description').textContent = "Tree reset. Ready.";
    }

    _insertBasic(node, val) {
        if (!node) return new TreeNode(val);
        if (val < node.val) node.left = this._insertBasic(node.left, val);
        else if (val > node.val) node.right = this._insertBasic(node.right, val);
        return node;
    }

    updateInfo() {
        const expl = document.getElementById('algo-explanation');
        if (expl) expl.textContent = "A Binary Search Tree (BST) is a tree where each node has at most two children. The left child's value is less than the parent, and right is greater.";

        const pseudo = document.getElementById('algo-pseudocode');
        if (pseudo) pseudo.innerHTML = `<code>
Insert(node, val):
  if node == null: return newNode(val)
  if val < node.val:
    node.left = Insert(node.left, val)
  else:
    node.right = Insert(node.right, val)
  return node
        </code>`;

        const tc = document.getElementById('time-complexity');
        if (tc) tc.textContent = "O(log n) avg, O(n) worst";

        const sc = document.getElementById('space-complexity');
        if (sc) sc.textContent = "O(h) where h is height";
    }

    calculatePositions() {
        if (!this.root) return;
        const traverse = (node, depth, x, horizontalSpacing) => {
            if (!node) return;
            node.x = x;
            node.y = 50 + depth * 80;
            if (node.left) traverse(node.left, depth + 1, x - horizontalSpacing, horizontalSpacing / 2);
            if (node.right) traverse(node.right, depth + 1, x + horizontalSpacing, horizontalSpacing / 2);
        };
        traverse(this.root, 0, engine.width / 2, engine.width / 4);
    }

    render() {
        engine.clear();
        if (!this.root) return;

        const drawEdges = (node) => {
            if (node.left) {
                engine.svg.append("line")
                    .attr("class", "graph-edge")
                    .attr("x1", node.x).attr("y1", node.y)
                    .attr("x2", node.left.x).attr("y2", node.left.y)
                    .attr("stroke", "var(--border-color)").attr("stroke-width", 2);
                drawEdges(node.left);
            }
            if (node.right) {
                engine.svg.append("line")
                    .attr("class", "graph-edge")
                    .attr("x1", node.x).attr("y1", node.y)
                    .attr("x2", node.right.x).attr("y2", node.right.y)
                    .attr("stroke", "var(--border-color)").attr("stroke-width", 2);
                drawEdges(node.right);
            }
        };
        drawEdges(this.root);

        const drawNodes = (node) => {
            const g = engine.svg.append("g")
                .attr("id", `node-${node.id}`)
                .attr("class", "graph-node")
                .attr("transform", `translate(${node.x}, ${node.y})`);

            g.append("circle")
                .attr("r", 20)
                .attr("fill", "var(--bg-card)")
                .attr("stroke", "var(--accent-blue)")
                .attr("stroke-width", 2);

            g.append("text")
                .attr("dy", ".35em")
                .attr("text-anchor", "middle")
                .attr("fill", "var(--text-main)")
                .text(node.val);

            if (node.left) drawNodes(node.left);
            if (node.right) drawNodes(node.right);
        };
        drawNodes(this.root);
    }

    getVal() {
        const v = parseInt(document.getElementById('bst-val').value);
        if (isNaN(v)) { window.showToast("Please enter a valid value", "error"); return null; }
        return v;
    }

    async insertEntry() {
        const val = this.getVal();
        if (val === null) return;

        const runId = engine.startNewRun();
        try {
            document.getElementById('bst-val').value = '';
            if (!this.root) {
                this.root = new TreeNode(val);
                this.calculatePositions();
                this.render(); engine.recordState(this);
                document.getElementById('step-description').textContent = `Inserted ${val} as ROOT.`;
                return;
            }

            let current = this.root;
            while (current) {
                d3.select(`#node-${current.id} circle`).transition().duration(300).attr("stroke", "var(--accent-yellow)").attr("stroke-width", 4);
                document.getElementById('step-description').textContent = `Comparing ${val} with ${current.val}`;
                await engine.sleep(runId, this);

                if (val === current.val) {
                    window.showToast("Value already exists", "warning");
                    d3.select(`#node-${current.id} circle`).transition().duration(200).attr("stroke", "var(--accent-blue)").attr("stroke-width", 2);
                    return;
                }

                let next = val < current.val ? current.left : current.right;
                if (!next) {
                    document.getElementById('step-description').textContent = `${val} ${val < current.val ? '<' : '>'} ${current.val}. Inserting as child.`;
                    if (val < current.val) current.left = new TreeNode(val);
                    else current.right = new TreeNode(val);
                    break;
                } else {
                    document.getElementById('step-description').textContent = `${val} ${val < current.val ? '<' : '>'} ${current.val}. Traversing ${val < current.val ? 'left' : 'right'}.`;
                    d3.select(`#node-${current.id} circle`).transition().duration(200).attr("stroke", "var(--accent-blue)").attr("stroke-width", 2);
                    current = next;
                }
            }

            this.calculatePositions();
            this.render(); engine.recordState(this);

            const treeNodes = [];
            const getTNodes = (n) => { if (n) { treeNodes.push(n); getTNodes(n.left); getTNodes(n.right); } };
            getTNodes(this.root);
            const newNode = treeNodes.find(n => n.val === val);

            if (newNode) {
                d3.select(`#node-${newNode.id} circle`).attr("fill", "var(--accent-green)");
                await engine.sleep(runId, this);
                d3.select(`#node-${newNode.id} circle`).transition().duration(500).attr("fill", "var(--bg-card)");
            }

            // Pause after completion
            engine.isPaused = true;
            const playIcon = document.querySelector('#play-pause i');
            if (playIcon) playIcon.className = 'fas fa-play';

        } catch (e) {
            if (e.message === "Animation Cancelled") return;
            throw e;
        }
    }

    async searchEntry() {
        const val = this.getVal();
        if (val === null) return;

        const runId = engine.startNewRun();
        try {
            document.getElementById('bst-val').value = '';
            let current = this.root;
            while (current) {
                d3.select(`#node-${current.id} circle`).transition().duration(300).attr("fill", "var(--accent-yellow)");
                document.getElementById('step-description').textContent = `Searching: comparing ${val} with ${current.val}`;
                await engine.sleep(runId, this);

                if (val === current.val) {
                    d3.select(`#node-${current.id} circle`).transition().duration(300).attr("fill", "var(--accent-green)");
                    document.getElementById('step-description').textContent = `Value ${val} found!`;
                    window.showToast("Found!", "success");
                    await engine.sleep(runId, this);
                    d3.select(`#node-${current.id} circle`).transition().duration(500).attr("fill", "var(--bg-card)");

                    // Pause after completion
                    engine.isPaused = true;
                    const playIcon = document.querySelector('#play-pause i');
                    if (playIcon) playIcon.className = 'fas fa-play';

                    return;
                }

                d3.select(`#node-${current.id} circle`).transition().duration(200).attr("fill", "var(--bg-card)");
                current = val < current.val ? current.left : current.right;
            }
            document.getElementById('step-description').textContent = `Value ${val} not found in the BST.`;
            window.showToast("Not Found", "error");

            // Pause after completion
            engine.isPaused = true;
            const playIcon = document.querySelector('#play-pause i');
            if (playIcon) playIcon.className = 'fas fa-play';

        } catch (e) {
            if (e.message === "Animation Cancelled") return;
            throw e;
        }
    }

    async deleteEntry() {
        const val = this.getVal();
        if (val === null) return;

        const runId = engine.startNewRun();
        try {
            document.getElementById('bst-val').value = '';
            if (!this.root) {
                window.showToast("Tree is empty", "warning");
                return;
            }

            document.getElementById('step-description').textContent = `Beginning deletion of ${val}. Searching...`;
            this.root = await this._deleteRecursive(this.root, val, runId);

            this.calculatePositions();
            this.render();
            engine.recordState(this);
            document.getElementById('step-description').textContent = `Deletion of ${val} complete.`;

            // Pause after completion
            engine.isPaused = true;
            const playIcon = document.querySelector('#play-pause i');
            if (playIcon) playIcon.className = 'fas fa-play';

        } catch (e) {
            if (e.message === "Animation Cancelled") {
                this.render();
                return;
            }
            throw e;
        }
    }

    async _deleteRecursive(node, val, runId) {
        if (!node) {
            window.showToast("Value not found", "warning");
            return null;
        }

        d3.select(`#node-${node.id} circle`).transition().duration(300).attr("stroke", "var(--accent-yellow)").attr("stroke-width", 4);
        document.getElementById('step-description').textContent = `Checking Node(${node.val}) for deletion...`;
        await engine.sleep(runId, this);

        if (val < node.val) {
            node.left = await this._deleteRecursive(node.left, val, runId);
            const nodeElem = d3.select(`#node-${node.id} circle`);
            if (!nodeElem.empty()) nodeElem.transition().duration(200).attr("stroke", "var(--accent-blue)").attr("stroke-width", 2);
        } else if (val > node.val) {
            node.right = await this._deleteRecursive(node.right, val, runId);
            const nodeElem = d3.select(`#node-${node.id} circle`);
            if (!nodeElem.empty()) nodeElem.transition().duration(200).attr("stroke", "var(--accent-blue)").attr("stroke-width", 2);
        } else {
            // Found it!
            d3.select(`#node-${node.id} circle`).transition().duration(300).attr("fill", "var(--accent-red)");
            document.getElementById('step-description').textContent = `Found ${val}! Handling deletion cases...`;
            await engine.sleep(runId, this);

            if (!node.left && !node.right) {
                document.getElementById('step-description').textContent = `Node ${val} is a leaf. Removing.`;
                return null;
            }

            if (!node.left) {
                document.getElementById('step-description').textContent = `Node ${val} has only right child. Replacing with child.`;
                return node.right;
            }
            if (!node.right) {
                document.getElementById('step-description').textContent = `Node ${val} has only left child. Replacing with child.`;
                return node.left;
            }

            // Two children case
            document.getElementById('step-description').textContent = `Node ${val} has two children. Finding in-order successor...`;
            let successor = node.right;
            while (successor.left) successor = successor.left;

            const successorVal = successor.val;
            document.getElementById('step-description').textContent = `In-order successor is ${successorVal}. Deleting successor from right subtree...`;
            // Delete successor first while current node still has old value
            node.right = await this._deleteRecursive(node.right, successorVal, runId);

            document.getElementById('step-description').textContent = `Replacing ${val} with successor ${successorVal}.`;
            node.val = successorVal;
            // No need for another sleep here as the final render/record will happen
        }
        return node;
    }
}

