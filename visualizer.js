/**
 * Tree Visualizer
 * Renders the recursion call tree as an interactive visual tree
 */

class TreeVisualizer {
  constructor(containerId) {
    this.container = document.getElementById(containerId);
    this.scale = 1;
    this.minScale = 0.2;
    this.maxScale = 2;
    this.displayMode = "compact"; // 'compact' or 'full'
  }

  /**
   * Render the recursion tree
   */
  render(treeData) {
    if (!treeData) {
      this.container.innerHTML =
        '<p class="placeholder">No tree data to display</p>';
      return;
    }

    this.container.innerHTML = "";

    // Extract function info from first call
    this.extractFunctionInfo(treeData);

    const treeElement = this.createTreeNode(treeData, null, true);
    this.container.appendChild(treeElement);

    // Draw connecting lines after DOM is rendered
    requestAnimationFrame(() => {
      this.drawConnections();
    });
  }

  /**
   * Extract function name and parameter names from the root call
   */
  extractFunctionInfo(node) {
    const match = node.call.match(/^(\w+)\((.*)\)$/);
    if (match) {
      this.funcName = match[1];
    }
  }

  /**
   * Create a tree node element recursively
   */
  createTreeNode(node, parent, isRoot = false) {
    const nodeDiv = document.createElement("div");
    nodeDiv.className = "tree-node";
    nodeDiv.dataset.nodeId = node.id;

    // Node content
    const contentDiv = document.createElement("div");
    contentDiv.className = "node-content";

    // Parse the call to extract meaningful info
    const nodeInfo = this.parseNodeCall(node, parent);

    // Determine node state
    const isSuccess = node.children.length === 0 && node.returnValue > 0;
    const isFailure = node.children.length === 0 && node.returnValue === 0;

    if (isSuccess) {
      contentDiv.classList.add("success");
    } else if (isFailure) {
      contentDiv.classList.add("failure");
    } else if (node.children.length === 0) {
      contentDiv.classList.add("base-case");
    }

    // Build the display content based on view mode
    if (this.displayMode === "full") {
      // Full mode: show complete function call
      contentDiv.innerHTML = this.createFullContent(node, isSuccess, isFailure);
    } else if (isRoot) {
      // Root node shows function name and array
      contentDiv.innerHTML = this.createRootContent(node, nodeInfo);
    } else {
      // Child nodes show compact info
      contentDiv.innerHTML = this.createCompactContent(
        node,
        nodeInfo,
        isSuccess,
        isFailure,
      );
    }

    contentDiv.title = `${node.call}\nReturn: ${this.formatValue(node.returnValue)}`;
    nodeDiv.appendChild(contentDiv);

    // Children container
    if (node.children.length > 0) {
      const childrenDiv = document.createElement("div");
      childrenDiv.className = "children-container";

      for (const child of node.children) {
        const childNode = this.createTreeNode(child, node, false);
        childrenDiv.appendChild(childNode);
      }

      nodeDiv.appendChild(childrenDiv);
    }

    return nodeDiv;
  }

  /**
   * Parse call parameters to extract useful info
   */
  parseNodeCall(node, parent) {
    const params = node.params || {};
    const info = {
      arr: params.arr,
      target: params.tar !== undefined ? params.tar : params.target,
      idx: params.idx !== undefined ? params.idx : params.index,
      ans: params.ans !== undefined ? params.ans : "",
      n: params.n,
    };

    // Get current coin if arr and idx exist
    if (
      info.arr &&
      typeof info.idx === "number" &&
      info.arr[info.idx] !== undefined
    ) {
      info.currentCoin = info.arr[info.idx];
    }

    // Determine what changed from parent
    if (parent && parent.params) {
      const parentParams = parent.params;
      info.tookCoin =
        parentParams.tar !== info.target && info.idx === parentParams.idx;
      info.skippedCoin = info.idx > parentParams.idx;
    }

    return info;
  }

  /**
   * Create root node display
   */
  createRootContent(node, info) {
    let html = `<div class="node-func-name">${this.funcName || "func"}</div>`;

    if (info.arr) {
      // Show negative values as crossed out (used coins)
      const arrDisplay = info.arr
        .map((v) => {
          if (v < 0) {
            return `<span class="used-coin">${Math.abs(v)}</span>`;
          }
          return v;
        })
        .join(" | ");
      html += `<div class="node-array">[${arrDisplay}]</div>`;
    }

    html += `<div class="node-params">`;
    if (info.target !== undefined) {
      html += `<span class="node-target">(${info.target})</span>`;
    }
    if (info.idx !== undefined) {
      html += `<span class="node-idx">idx:${info.idx}</span>`;
    }
    html += `</div>`;

    return html;
  }

  /**
   * Create compact node display (like the handwritten diagram)
   */
  createCompactContent(node, info, isSuccess, isFailure) {
    let html = "";

    // Show star for success, X for failure
    if (isSuccess) {
      html += `<span class="node-star">★</span>`;
    } else if (isFailure) {
      html += `<span class="node-x">✗</span>`;
    }

    // Show the current coin (circled) if available
    // Negative value means coin is used/blocked
    if (info.currentCoin !== undefined) {
      if (info.currentCoin < 0) {
        // Coin is used/blocked - show as unavailable
        html += `<span class="node-coin blocked">${Math.abs(info.currentCoin)}</span>`;
      } else {
        html += `<span class="node-coin">${info.currentCoin}</span>`;
      }
    } else if (
      info.idx !== undefined &&
      info.arr &&
      info.idx >= info.arr.length
    ) {
      // Out of bounds - show X
      html += `<span class="node-x">✗</span>`;
    }

    // Show remaining target in parentheses
    if (info.target !== undefined) {
      html += `<span class="node-target">(${info.target})</span>`;
    }

    // Show idx value
    if (info.idx !== undefined) {
      html += `<span class="node-idx-badge">i:${info.idx}</span>`;
    }

    // Show accumulated answer if it exists and is non-empty
    if (info.ans && info.ans.length > 0) {
      html += `<div class="node-ans">"${info.ans}"</div>`;
    }

    return html || node.call;
  }

  /**
   * Create full content display (shows complete function call)
   */
  createFullContent(node, isSuccess, isFailure) {
    let html = "";

    // Show star for success, X for failure
    if (isSuccess) {
      html += `<span class="node-star">★</span> `;
    } else if (isFailure) {
      html += `<span class="node-x">✗</span> `;
    }

    // Format the call for display
    let call = node.call;

    // Shorten array representations
    call = call.replace(/\[([^\]]{15,})\]/g, (match, content) => {
      const items = content.split(",");
      if (items.length > 3) {
        return `[${items.slice(0, 2).join(",")},...(${items.length})]`;
      }
      return match;
    });

    // Truncate very long calls
    if (call.length > 45) {
      const funcMatch = call.match(/^(\w+)\((.+)\)$/);
      if (funcMatch) {
        const funcName = funcMatch[1];
        const params = funcMatch[2];
        if (params.length > 35) {
          call = `${funcName}(${params.substring(0, 30)}...)`;
        }
      }
    }

    html += `<span class="node-call-text">${call}</span>`;

    // Show return value for leaf nodes
    if (node.children.length === 0) {
      html += `<span class="node-return-inline">→ ${this.formatValue(node.returnValue)}</span>`;
    }

    return html;
  }

  /**
   * Format value for display
   */
  formatValue(value) {
    if (value === undefined) return "undefined";
    if (value === null) return "null";
    if (typeof value === "object") {
      return JSON.stringify(value);
    }
    return String(value);
  }

  /**
   * Draw SVG connecting lines between nodes
   */
  drawConnections() {
    const existingSvg = this.container.querySelector(".tree-svg");
    if (existingSvg) {
      existingSvg.remove();
    }

    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.classList.add("tree-svg");
    svg.style.position = "absolute";
    svg.style.top = "0";
    svg.style.left = "0";
    svg.style.width = "100%";
    svg.style.height = "100%";
    svg.style.overflow = "visible";
    svg.style.pointerEvents = "none";

    this.container.style.position = "relative";

    // Find all parent-child relationships and draw lines
    const treeNodes = this.container.querySelectorAll(".tree-node");

    treeNodes.forEach((node) => {
      const childrenContainer = node.querySelector(
        ":scope > .children-container",
      );
      if (childrenContainer) {
        const parentContent = node.querySelector(":scope > .node-content");
        const children = childrenContainer.querySelectorAll(
          ":scope > .tree-node",
        );

        children.forEach((child) => {
          const childContent = child.querySelector(":scope > .node-content");
          this.drawLine(svg, parentContent, childContent);
        });
      }
    });

    this.container.insertBefore(svg, this.container.firstChild);
  }

  /**
   * Draw a line between two elements
   */
  drawLine(svg, from, to) {
    const containerRect = this.container.getBoundingClientRect();
    const fromRect = from.getBoundingClientRect();
    const toRect = to.getBoundingClientRect();

    const x1 = fromRect.left + fromRect.width / 2 - containerRect.left;
    const y1 = fromRect.top - containerRect.top;
    const x2 = toRect.left + toRect.width / 2 - containerRect.left;
    const y2 = toRect.bottom - containerRect.top;

    // Create path with a slight curve (upside down - from top of parent to bottom of child)
    const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    const midY = (y1 + y2) / 2;
    const d = `M ${x1} ${y1} Q ${x1} ${midY}, ${(x1 + x2) / 2} ${midY} T ${x2} ${y2}`;

    path.setAttribute("d", d);
    path.classList.add("tree-line");
    path.style.stroke = "#b0b0b0";
    path.style.strokeWidth = "2";
    path.style.fill = "none";

    svg.appendChild(path);

    // Add arrow head (pointing up)
    const arrow = document.createElementNS(
      "http://www.w3.org/2000/svg",
      "polygon",
    );
    const arrowSize = 6;
    const arrowPoints = `${x2},${y2} ${x2 - arrowSize},${y2 + arrowSize * 1.5} ${x2 + arrowSize},${y2 + arrowSize * 1.5}`;
    arrow.setAttribute("points", arrowPoints);
    arrow.classList.add("tree-arrow");
    arrow.style.fill = "#b0b0b0";

    svg.appendChild(arrow);
  }

  /**
   * Zoom controls
   */
  zoomIn() {
    this.scale = Math.min(this.scale * 1.2, this.maxScale);
    this.applyZoom();
  }

  zoomOut() {
    this.scale = Math.max(this.scale / 1.2, this.minScale);
    this.applyZoom();
  }

  resetZoom() {
    this.scale = 1;
    this.applyZoom();
  }

  applyZoom() {
    this.container.style.transform = `scale(${this.scale})`;
    this.container.style.transformOrigin = "top center";
  }
}

// Global visualizer instance
let visualizer;

function initVisualizer() {
  visualizer = new TreeVisualizer("tree");
}

function zoomIn() {
  if (visualizer) visualizer.zoomIn();
}

function zoomOut() {
  if (visualizer) visualizer.zoomOut();
}

function resetZoom() {
  if (visualizer) visualizer.resetZoom();
}

// Initialize on load
document.addEventListener("DOMContentLoaded", initVisualizer);
