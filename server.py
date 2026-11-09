"""
RÊVE FRENCH CAFÉ & TEA - DEV SERVER RUNNER
Forwarder calling tools/server.py
"""
import sys
import os
import subprocess

if __name__ == '__main__':
    tools_server = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'tools', 'server.py')
    sys.exit(subprocess.call([sys.executable, tools_server] + sys.argv[1:]))
