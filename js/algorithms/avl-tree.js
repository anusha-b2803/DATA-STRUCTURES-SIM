import { engine } from '../animation-engine.js';
import BSTVisualizer from './bst.js'; // Extend and reuse the tree node structure

class AVLNode {
    constructor(val) {
        this.val = val;
        this.left = null;
        this.right = null;
        this.height = 1;
        this.x = 0;
        this.y = 0;
        this.id = Math.random().toString(36).substr(2, 9);
    }
}

export default class AVLTreeVisualizer extends BSTVisualizer {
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
                <button id="bst-insert" class="btn-primary">Insert Auto-Balance</button>
            </div>
        `;
        document.getElementById('bst-insert').onclick = () => this.insertEntry();
    }

    async init() {
        this.root = null;
        this.render(); engine.recordState(this);
        this.updateInfo();
    }

    reset() {
        this.render(); engine.recordState(this);
        document.getElementById('step-description').textContent = "AVL Tree reset. Ready.";
    }

    updateInfo() {
        const expl = document.getElementById('algo-explanation');
        if (expl) expl.textContent = "AVL Tree is a self-balancing Binary Search Tree where the difference between heights of left and right subtrees cannot be more than one for all nodes.";

        const pseudo = document.getElementById('algo-pseudocode');
        if (pseudo) pseudo.innerHTML = `<code>
If balanceFactor > 1 & val < left.val: Right Rotate
If balanceFactor < -1 & val > right.val: Left Rotate
If balanceFactor > 1 & val > left.val: Left-Right Rotate
If balanceFactor < -1 & val < right.val: Right-Left Rotate
        </code>`;

        const tc = document.getElementById('time-complexity');
        if (tc) tc.textContent = "Time: O(log n)";

        const sc = document.getElementById('space-complexity');
        if (sc) sc.textContent = "Space: O(n)";
    }

    getHeight(node) {
        return node ? node.height : 0;
    }

    getBalance(node) {
        return node ? this.getHeight(node.left) - this.getHeight(node.right) : 0;
    }

    // Add Balance factors to render
    render() {
        super.render(); engine.recordState(this); // Draw standard BST
        if (!this.root) return;

        const drawBF = (node) => {
            const bf = this.getBalance(node);
            const g = d3.select(`#node-${node.id}`);
            if (!g.empty()) {
                g.append("text")
                    .attr("x", 25)
                    .attr("y", -15)
                    .attr("font-size", "12px")
                    .attr("fill", Math.abs(bf) > 1 ? "var(--accent-red)" : "var(--accent-green)")
                    .text(`BF:${bf}`);
            }
            if (node.left) drawBF(node.left);
            if (node.right) drawBF(node.right);
        };
        drawBF(this.root);
    }

    async rightRotate(y, runId) {
        document.getElementById('step-description').textContent = `Right Rotating around Node ${y.val}...`;
        await engine.sleep(runId, this);

        let x = y.left;
        let T2 = x.right;
        x.right = y;
        y.left = T2;
        y.height = Math.max(this.getHeight(y.left), this.getHeight(y.right)) + 1;
        x.height = Math.max(this.getHeight(x.left), this.getHeight(x.right)) + 1;
        return x;
    }

    async leftRotate(x, runId) {
        document.getElementById('step-description').textContent = `Left Rotating around Node ${x.val}...`;
        await engine.sleep(runId, this);

        let y = x.right;
        let T2 = y.left;
        y.left = x;
        x.right = T2;
        x.height = Math.max(this.getHeight(x.left), this.getHeight(x.right)) + 1;
        y.height = Math.max(this.getHeight(y.left), this.getHeight(y.right)) + 1;
        return y;
    }

    async insertEntry() {
        const val = this.getVal();
        if (val === null) return;

        const runId = engine.startNewRun();
        try {
            document.getElementById('bst-val').value = '';
            this.root = await this._insertAVL(this.root, val, runId);
            this.calculatePositions();
            this.render(); engine.recordState(this);

            // Pause after completion
            engine.isPaused = true;
            const playIcon = document.querySelector('#play-pause i');
            if (playIcon) playIcon.className = 'fas fa-play';

        } catch (e) {
            if (e.message === "Animation Cancelled") return;
            throw e;
        }
    }

    async _insertAVL(node, val, runId) {
        if (!node) {
            document.getElementById('step-description').textContent = `Inserted ${val}`;
            return new AVLNode(val);
        }

        if (val < node.val) {
            node.left = await this._insertAVL(node.left, val, runId);
        } else if (val > node.val) {
            node.right = await this._insertAVL(node.right, val, runId);
        } else {
            return node; // Duplicate
        }

        node.height = 1 + Math.max(this.getHeight(node.left), this.getHeight(node.right));
        let balance = this.getBalance(node);

        // If this node becomes unbalanced, then there are 4 cases
        if (balance > 1 && this.getBalance(node.left) >= 0) {
            document.getElementById('step-description').textContent = `Left-Left Unbalance at ${node.val} (BF=${balance}). Right Rotating...`;
            await engine.sleep(runId, this);
            return await this.rightRotate(node, runId);
        }

        if (balance < -1 && this.getBalance(node.right) <= 0) {
            document.getElementById('step-description').textContent = `Right-Right Unbalance at ${node.val} (BF=${balance}). Left Rotating...`;
            await engine.sleep(runId, this);
            return await this.leftRotate(node, runId);
        }

        if (balance > 1 && this.getBalance(node.left) < 0) {
            document.getElementById('step-description').textContent = `Left-Right Unbalance at ${node.val}. Left Rotating child ${node.left.val}...`;
            await engine.sleep(runId, this);
            node.left = await this.leftRotate(node.left, runId);
            this.calculatePositions(); this.render(); engine.recordState(this);

            document.getElementById('step-description').textContent = `Now Right Rotating ${node.val}...`;
            await engine.sleep(runId, this);
            return await this.rightRotate(node, runId);
        }

        if (balance < -1 && this.getBalance(node.right) > 0) {
            document.getElementById('step-description').textContent = `Right-Left Unbalance at ${node.val}. Right Rotating child ${node.right.val}...`;
            await engine.sleep(runId, this);
            node.right = await this.rightRotate(node.right, runId);
            this.calculatePositions(); this.render(); engine.recordState(this);

            document.getElementById('step-description').textContent = `Now Left Rotating ${node.val}...`;
            await engine.sleep(runId, this);
            return await this.leftRotate(node, runId);
        }

        return node;
    }
}

