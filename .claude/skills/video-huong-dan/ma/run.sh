#!/bin/bash
curl -s --max-time 600 --data-binary @- http://127.0.0.1:${PORT:-9911}/
