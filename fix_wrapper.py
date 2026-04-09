import re

with open("components/classroom/classroom-layout.tsx", "r") as f:
    content = f.read()

# Fix the outer wrapper so the header spans full width and the 2 columns sit below it
old_wrapper = '<div className="flex h-screen flex-col lg:flex-row bg-gray-50 dark:bg-gray-900 text-gray-900 dark:text-gray-100 font-sans overflow-hidden">'
new_wrapper = '<div className="flex h-screen flex-col bg-gray-50 dark:bg-gray-900 text-gray-900 dark:text-gray-100 font-sans overflow-hidden">'
content = content.replace(old_wrapper, new_wrapper)

with open("components/classroom/classroom-layout.tsx", "w") as f:
    f.write(content)
