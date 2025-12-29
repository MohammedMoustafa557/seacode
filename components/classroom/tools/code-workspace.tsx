import { Terminal, Play, AlertCircle } from "lucide-react";

export function CodeWorkspace() {
    const codeSnippet = `function calculateTotal(items) {
  return items.reduce((acc, item) => {
    // Error: 'price' might be undefined
    return acc + item.price; 
  }, 0);
}

// Fixing the bug:
// Check if price exists before adding`;

    return (
        <div className="h-full flex flex-col md:flex-row bg-[#1e1e1e] text-white font-mono overflow-hidden">
            {/* Editor Side */}
            <div className="flex-1 flex flex-col border-r border-gray-700">
                <div className="h-10 bg-[#252526] flex items-center px-4 justify-between border-b border-gray-700">
                    <span className="text-sm text-gray-400">script.js</span>
                    <div className="flex gap-2">
                        <button className="p-1 hover:bg-gray-700 rounded"><Play className="w-4 h-4 text-green-500" /></button>
                    </div>
                </div>
                <div className="flex-1 p-4 overflow-auto">
                <pre className="text-sm leading-relaxed">
                    <code className="language-javascript">
                        {codeSnippet.split('\n').map((line, i) => (
                            <div key={i} className="flex">
                                <span className="w-8 text-gray-600 select-none text-right mr-4">{i + 1}</span>
                                <span className={line.includes('Error') ? 'bg-red-900/30 w-full block border-l-2 border-red-500 pl-1' : ''}>{line}</span>
                            </div>
                        ))}
                    </code>
                </pre>
                </div>
            </div>

            {/* AI Explanation Side */}
            <div className="w-full md:w-1/3 bg-[#1e1e1e] flex flex-col">
                <div className="h-10 bg-[#252526] flex items-center px-4 border-b border-gray-700">
                    <Terminal className="w-4 h-4 mr-2 text-blue-400" />
                    <span className="text-sm font-sans">AI Analysis</span>
                </div>
                <div className="flex-1 p-6 font-sans bg-[#2d2d2d]">
                    <div className="flex items-start gap-3 mb-4">
                        <AlertCircle className="w-6 h-6 text-yellow-500 mt-1" />
                        <div>
                            <h4 className="font-bold text-yellow-500">Potential Crash Detected</h4>
                            <p className="text-sm text-gray-300 mt-1">In line 3, accessing <code>item.price</code> without verification might cause a crash if the item object is malformed.</p>
                        </div>
                    </div>

                    <div className="bg-black/30 p-4 rounded-lg border border-gray-700">
                        <p className="text-sm text-gray-400 mb-2">Suggested Fix:</p>
                        <code className="text-green-400 text-sm">return acc + (item.price || 0);</code>
                    </div>
                </div>
            </div>
        </div>
    );
}