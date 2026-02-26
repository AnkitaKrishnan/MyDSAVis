/**
 * Main Application Logic
 * Handles user interactions and coordinates parsing/visualization
 */

// Example code templates
const examples = {
  fibonacci: {
    code: `int fib(int n) {
    if (n <= 1) {
        return n;
    }
    return fib(n - 1) + fib(n - 2);
}`,
    funcName: "fib",
    params: "5",
  },

  factorial: {
    code: `int factorial(int n) {
    if (n <= 1) {
        return 1;
    }
    return n * factorial(n - 1);
}`,
    funcName: "factorial",
    params: "5",
  },

  power: {
    code: `int power(int base, int exp) {
    if (exp == 0) {
        return 1;
    }
    if (exp % 2 == 0) {
        int half = power(base, exp / 2);
        return half * half;
    }
    return base * power(base, exp - 1);
}`,
    funcName: "power",
    params: "2, 5",
  },

  gcd: {
    code: `int gcd(int a, int b) {
    if (b == 0) {
        return a;
    }
    return gcd(b, a % b);
}`,
    funcName: "gcd",
    params: "48, 18",
  },

  sum: {
    code: `int sumArray(int vector<int> &arr, int n) {
    if (n <= 0) {
        return 0;
    }
    return arr[n - 1] + sumArray(arr, n - 1);
}`,
    funcName: "sumArray",
    params: "[1, 2, 3, 4, 5], 5",
  },

  coinCombo: {
    code: `int combinationInfiCoinSub(vector<int> &arr, int tar, int idx, string ans) {
    if (tar == 0 || arr.size() == idx) {
        if (tar == 0) {
            cout << ans << endl;
            return 1;
        } else {
            return 0;
        }
    }
    int count = 0;
    if (tar - arr[idx] >= 0) {
        count += combinationInfiCoinSub(arr, tar - arr[idx], idx, ans + to_string(arr[idx]));
        count += combinationInfiCoinSub(arr, tar, idx + 1, ans);
    }
    return count;
}`,
    funcName: "combinationInfiCoinSub",
    params: '{2,3},5,0,""',
  },
};

/**
 * Load an example into the editor
 */
function loadExample(name) {
  const example = examples[name];
  if (!example) return;

  document.getElementById("codeInput").value = example.code;
  document.getElementById("funcName").value = example.funcName;
  document.getElementById("funcParams").value = example.params;

  // Auto-visualize
  visualizeRecursion();
}

/**
 * Main visualization function
 */
function visualizeRecursion() {
  const code = document.getElementById("codeInput").value.trim();
  const funcName = document.getElementById("funcName").value.trim();
  const params = document.getElementById("funcParams").value.trim();

  // Validation
  if (!code) {
    showError("Please enter C++ code");
    return;
  }

  if (!funcName) {
    showError("Please enter the function name");
    return;
  }

  if (!params) {
    showError("Please enter the function parameters");
    return;
  }

  try {
    // Parse and trace the recursion
    const result = parser.trace(code, funcName, params);

    // Store for re-rendering when toggling view mode
    window.lastTreeResult = result.tree;

    // Render the tree
    visualizer.render(result.tree);

    // Update stats
    updateStats(result.totalCalls, result.maxDepth);

    // Show error if there was one during execution
    if (result.error) {
      showError(
        `Execution stopped: ${result.error}\n\nPartial tree is displayed.`,
      );
    }
  } catch (error) {
    showError(error.message);
    console.error("Visualization error:", error);
  }
}

/**
 * Toggle between compact and full view mode
 */
function toggleViewMode() {
  if (!visualizer) return;

  visualizer.displayMode =
    visualizer.displayMode === "compact" ? "full" : "compact";

  const btn = document.getElementById("viewModeBtn");
  btn.textContent = visualizer.displayMode === "compact" ? "📝" : "📋";
  btn.title =
    visualizer.displayMode === "compact"
      ? "Switch to Full View"
      : "Switch to Compact View";

  // Re-render with new mode
  if (window.lastTreeResult) {
    visualizer.render(window.lastTreeResult);
  }
}

/**
 * Update statistics display
 */
function updateStats(totalCalls, maxDepth) {
  const statsEl = document.getElementById("stats");
  statsEl.classList.remove("hidden");

  document.getElementById("totalCalls").textContent =
    `Total Calls: ${totalCalls}`;
  document.getElementById("maxDepth").textContent = `Max Depth: ${maxDepth}`;
}

/**
 * Show error modal
 */
function showError(message) {
  const modal = document.getElementById("errorModal");
  const messageEl = document.getElementById("errorMessage");

  messageEl.textContent = message;
  modal.classList.remove("hidden");
}

/**
 * Close error modal
 */
function closeError() {
  const modal = document.getElementById("errorModal");
  modal.classList.add("hidden");
}

/**
 * Save tree as image
 */
function saveAsImage() {
  const treeContainer = document.getElementById("tree");

  if (!treeContainer || treeContainer.querySelector(".placeholder")) {
    showError("No tree to save. Please visualize a recursion first.");
    return;
  }

  const saveBtn = document.getElementById("saveBtn");
  const originalText = saveBtn.textContent;
  saveBtn.textContent = "⏳";
  saveBtn.disabled = true;

  // Get the actual content size
  const tree = document.getElementById("tree");

  html2canvas(tree, {
    backgroundColor: "#ffffff",
    scale: 2,
    logging: false,
    useCORS: true,
    allowTaint: true,
    scrollX: 0,
    scrollY: 0,
    windowWidth: tree.scrollWidth,
    windowHeight: tree.scrollHeight,
  })
    .then((canvas) => {
      // Create download link
      const link = document.createElement("a");
      const funcName = document.getElementById("funcName").value || "recursion";
      link.download = `${funcName}_tree.png`;
      link.href = canvas.toDataURL("image/png");
      link.click();

      saveBtn.textContent = originalText;
      saveBtn.disabled = false;
    })
    .catch((err) => {
      console.error("Save failed:", err);
      showError("Failed to save image. Try zooming out first.");
      saveBtn.textContent = originalText;
      saveBtn.disabled = false;
    });
}

// Close modal on outside click
document.addEventListener("click", (e) => {
  const modal = document.getElementById("errorModal");
  if (e.target === modal) {
    closeError();
  }
});

// Keyboard shortcut to visualize (Ctrl/Cmd + Enter)
document.addEventListener("keydown", (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
    e.preventDefault();
    visualizeRecursion();
  }

  // Escape to close modal
  if (e.key === "Escape") {
    closeError();
  }
});

// Initialize with default example on load
document.addEventListener("DOMContentLoaded", () => {
  // Small delay to ensure everything is ready
  setTimeout(() => {
    visualizeRecursion();
  }, 100);
});
