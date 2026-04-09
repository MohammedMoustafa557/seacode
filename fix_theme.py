import re

with open("components/classroom/classroom-layout.tsx", "r") as f:
    content = f.read()

# Replace hardcoded hex colors with semantic tailwind classes mapped roughly to the dark mode aesthetic but supporting light mode
color_map = {
    "bg-[#1A1D24]": "bg-gray-50 dark:bg-gray-900",
    "bg-[#2A2D35]": "bg-gray-200 dark:bg-gray-800",
    "bg-[#0D0F12]": "bg-white dark:bg-gray-950",
    "bg-[#21242C]": "bg-white dark:bg-gray-900/50",
    "border-[#2A2D35]": "border-gray-200 dark:border-gray-800",
    "text-[#1A1D24]": "text-gray-900 dark:text-gray-900", # keep text dark when bg is white for contrast
    "text-white": "text-gray-900 dark:text-gray-100",
    "text-gray-400": "text-gray-500 dark:text-gray-400",
    "text-gray-500": "text-gray-400 dark:text-gray-500",
    "text-gray-300": "text-gray-600 dark:text-gray-300",
}

for old, new in color_map.items():
    content = content.replace(old, new)

# Fix responsiveness
content = content.replace('w-[400px]', 'w-full lg:w-80 xl:w-96')
content = content.replace('flex h-screen flex-col', 'flex h-screen flex-col lg:flex-row') # outer layout was already flex-col, need to ensure the main wrapper handles lg
# Actually, looking at the layout, it's a top header, then a 2-col flex. Let's fix the 2-col part.
content = content.replace('<div className="flex flex-1 overflow-hidden">', '<div className="flex flex-col lg:flex-row flex-1 overflow-hidden">')

# Fix heights
content = content.replace('h-[500px]', 'h-auto min-h-[400px] lg:h-[500px]')
content = content.replace('h-[600px]', 'h-auto min-h-[500px] lg:h-[600px]')

with open("components/classroom/classroom-layout.tsx", "w") as f:
    f.write(content)
