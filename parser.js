/**
 * C++ Recursive Function Parser
 * Parses simple C++ recursive functions and converts them to executable JavaScript
 */

class RecursionParser {
  constructor() {
    this.maxCalls = 2000; // Safety limit
    this.callCount = 0;
    this.maxDepth = 0;
    this.callTree = null;
  }

  /**
   * Parse C++ code and extract function information
   */
  parseFunction(code, funcName) {
    // Remove comments
    code = code.replace(/\/\/.*$/gm, "");
    code = code.replace(/\/\*[\s\S]*?\*\//g, "");

    // Find function definition
    const funcRegex = new RegExp(
      `(\\w+)\\s+${funcName}\\s*\\(([^)]*)\\)\\s*\\{([\\s\\S]*?)\\}(?=\\s*(?:\\w|$|\\}))`,
      "g",
    );

    // Try to find the function - handle nested braces
    const startMatch = code.match(
      new RegExp(`(\\w+)\\s+${funcName}\\s*\\(([^)]*)\\)\\s*\\{`),
    );
    if (!startMatch) {
      throw new Error(`Function "${funcName}" not found in the code`);
    }

    const returnType = startMatch[1];
    const params = this.parseParams(startMatch[2]);

    // Find matching closing brace
    const startIndex = code.indexOf(startMatch[0]) + startMatch[0].length - 1;
    let braceCount = 1;
    let endIndex = startIndex + 1;

    while (braceCount > 0 && endIndex < code.length) {
      if (code[endIndex] === "{") braceCount++;
      if (code[endIndex] === "}") braceCount--;
      endIndex++;
    }

    const body = code.substring(startIndex + 1, endIndex - 1);

    return {
      name: funcName,
      returnType,
      params,
      body: body.trim(),
    };
  }

  /**
   * Parse function parameters
   */
  parseParams(paramStr) {
    if (!paramStr.trim()) return [];

    return paramStr.split(",").map((p) => {
      const parts = p.trim().split(/\s+/);
      // Remove &, *, and [] from parameter names (e.g., int arr[] -> arr)
      let name = parts[parts.length - 1].replace(/[&*\[\]]/g, "");
      return {
        type: parts.slice(0, -1).join(" "),
        name: name,
      };
    });
  }

  /**
   * Convert C++ body to JavaScript
   */
  convertToJS(funcInfo) {
    let body = funcInfo.body;

    // Replace common C++ syntax with JavaScript equivalents
    const replacements = [
      // Vector/array size
      [/(\w+)\.size\(\)/g, "$1.length"],
      [/(\w+)\.length\(\)/g, "$1.length"],

      // String operations - single arg substr must come before two-arg
      [/(\w+)\.substr\(([^,)]+)\)/g, "$1.substring($2)"],
      [/(\w+)\.substr\(([^,)]+),\s*([^)]+)\)/g, "$1.substring($2, $2 + $3)"],
      [/(\w+)\.empty\(\)/g, "($1.length === 0)"],

      // to_string function - convert to String()
      [/to_string\(([^)]+)\)/g, "String($1)"],

      // stoi/stol/stod - convert to Number
      [/stoi\(([^)]+)\)/g, "parseInt($1)"],
      [/stol\(([^)]+)\)/g, "parseInt($1)"],
      [/stod\(([^)]+)\)/g, "parseFloat($1)"],

      // Math functions
      [/max\(/g, "Math.max("],
      [/min\(/g, "Math.min("],
      [/abs\(/g, "Math.abs("],
      [/floor\(/g, "Math.floor("],
      [/ceil\(/g, "Math.ceil("],
      [/pow\(/g, "Math.pow("],
      [/sqrt\(/g, "Math.sqrt("],

      // Boolean values
      [/\btrue\b/g, "true"],
      [/\bfalse\b/g, "false"],

      // Remove type declarations from variable definitions
      [
        /\b(int|long|double|float|char|bool|string|auto)\s+(\w+)\s*=/g,
        "let $2 =",
      ],
      [
        /\b(int|long|double|float|char|bool|string|auto)\s+(\w+)\s*;/g,
        "let $2;",
      ],

      // Vector initialization
      [/vector<[^>]+>\s+(\w+)/g, "let $1 = []"],

      // Logical operators (already same in JS)
      [/&&/g, "&&"],
      [/\|\|/g, "||"],

      // Integer division (be more careful - only for standalone division)
      [/(\([^)]+\))\s*\/\s*(\d+)/g, "Math.floor($1 / $2)"],

      // cout/print (replace with empty but keep the semicolon logic working)
      [/cout\s*<<[^;]+;/g, "; /* cout */"],
      [/printf\([^)]*\);/g, "; /* printf */"],

      // endl (in case it appears separately)
      [/\bendl\b/g, "'\\n'"],

      // NULL/nullptr
      [/\bNULL\b/g, "null"],
      [/\bnullptr\b/g, "null"],
    ];

    for (const [pattern, replacement] of replacements) {
      body = body.replace(pattern, replacement);
    }

    return body;
  }

  /**
   * Create a traced version of the function that builds the call tree
   */
  createTracedFunction(funcInfo) {
    const jsBody = this.convertToJS(funcInfo);
    const paramNames = funcInfo.params.map((p) => p.name);

    const self = this;

    // Create the traced function
    const tracedFuncCode = `
            (function createTraced() {
                const callStack = [];
                let callIdCounter = 0;
                
                // Deep copy function to capture array/object state at call time
                function deepCopy(val) {
                    if (Array.isArray(val)) return [...val].map(v => deepCopy(v));
                    if (val && typeof val === 'object') return JSON.parse(JSON.stringify(val));
                    return val;
                }
                
                function ${funcInfo.name}(${paramNames.join(", ")}) {
                    if (self.callCount >= self.maxCalls) {
                        throw new Error('Maximum recursion limit reached (${this.maxCalls} calls). Try with smaller input.');
                    }
                    self.callCount++;
                    
                    const currentDepth = callStack.length;
                    if (currentDepth > self.maxDepth) {
                        self.maxDepth = currentDepth;
                    }
                    
                    const callId = callIdCounter++;
                    const node = {
                        id: callId,
                        call: '${funcInfo.name}(' + [${paramNames.join(", ")}].map(v => JSON.stringify(v)).join(', ') + ')',
                        params: { ${paramNames.map((p) => `${p}: deepCopy(${p})`).join(", ")} },
                        children: [],
                        returnValue: undefined,
                        depth: currentDepth
                    };
                    
                    if (callStack.length > 0) {
                        callStack[callStack.length - 1].children.push(node);
                    } else {
                        self.callTree = node;
                    }
                    
                    callStack.push(node);
                    
                    try {
                        const __result__ = (function() {
                            ${jsBody}
                        })();
                        
                        node.returnValue = __result__;
                        callStack.pop();
                        return __result__;
                    } catch (e) {
                        callStack.pop();
                        throw e;
                    }
                }
                
                return ${funcInfo.name};
            })()
        `;

    try {
      return eval(tracedFuncCode);
    } catch (e) {
      throw new Error(
        `Failed to parse function: ${e.message}\n\nConverted code:\n${jsBody}`,
      );
    }
  }

  /**
   * Execute the function and build the call tree
   */
  trace(code, funcName, params) {
    this.callCount = 0;
    this.maxDepth = 0;
    this.callTree = null;

    const funcInfo = this.parseFunction(code, funcName);
    const tracedFunc = this.createTracedFunction(funcInfo);

    // Parse parameters
    const parsedParams = this.parseInputParams(params, funcInfo.params);

    // Execute the function
    try {
      const result = tracedFunc(...parsedParams);
      return {
        tree: this.callTree,
        result,
        totalCalls: this.callCount,
        maxDepth: this.maxDepth + 1,
      };
    } catch (e) {
      if (this.callTree) {
        return {
          tree: this.callTree,
          error: e.message,
          totalCalls: this.callCount,
          maxDepth: this.maxDepth + 1,
        };
      }
      throw e;
    }
  }

  /**
   * Parse input parameters from string
   * Handles complex inputs like: {2,3,5,7},10,0,""
   */
  parseInputParams(paramStr, paramDefs) {
    const values = this.smartSplit(paramStr);

    return values.map((val, i) => {
      const type = paramDefs[i]?.type || "";
      val = val.trim();

      // Try to parse arrays (both {} and [] syntax)
      if (val.startsWith("[") || val.startsWith("{")) {
        try {
          return JSON.parse(val.replace(/\{/g, "[").replace(/\}/g, "]"));
        } catch {
          return val;
        }
      }

      // Parse empty string
      if (val === '""' || val === "''") {
        return "";
      }

      // Parse strings (remove quotes if present)
      if (
        (val.startsWith('"') && val.endsWith('"')) ||
        (val.startsWith("'") && val.endsWith("'"))
      ) {
        return val.slice(1, -1);
      }

      // Parse numbers
      if (!isNaN(val) && val !== "") {
        if (
          type.includes("double") ||
          type.includes("float") ||
          val.includes(".")
        ) {
          return parseFloat(val);
        }
        return parseInt(val);
      }

      // Boolean
      if (val === "true") return true;
      if (val === "false") return false;

      return val;
    });
  }

  /**
   * Smart split that respects brackets and quotes
   * Splits by comma but ignores commas inside {}, [], or quotes
   */
  smartSplit(str) {
    const result = [];
    let current = "";
    let depth = 0;
    let inQuotes = false;
    let quoteChar = null;

    for (let i = 0; i < str.length; i++) {
      const char = str[i];

      // Handle quotes
      if ((char === '"' || char === "'") && (i === 0 || str[i - 1] !== "\\")) {
        if (!inQuotes) {
          inQuotes = true;
          quoteChar = char;
        } else if (char === quoteChar) {
          inQuotes = false;
          quoteChar = null;
        }
        current += char;
        continue;
      }

      // Handle brackets
      if (!inQuotes) {
        if (char === "{" || char === "[" || char === "(") {
          depth++;
        } else if (char === "}" || char === "]" || char === ")") {
          depth--;
        }

        // Split on comma only at depth 0 and not in quotes
        if (char === "," && depth === 0) {
          result.push(current.trim());
          current = "";
          continue;
        }
      }

      current += char;
    }

    // Don't forget the last parameter
    if (current.trim()) {
      result.push(current.trim());
    }

    return result;
  }
}

// Global parser instance
const parser = new RecursionParser();
