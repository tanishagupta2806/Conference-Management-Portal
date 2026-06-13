#!/bin/bash
TOKEN=$(node -e "const jwt=require('jsonwebtoken'); console.log(jwt.sign({ id: '65f0a2b3c4d5e6f7a8b9c0d1', role: 'SUPER_ADMIN' }, 'supersecret', { expiresIn: '1h' }))")
curl -X POST http://localhost:5001/api/conferences \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "name": "Backend Debug Conference",
    "shortName": "BDC",
    "earlyBirdDeadline": "2026-05-01",
    "registrationCategories": [{"name":"Author","regularFee":100,"earlyBirdFee":80}],
    "selectedTemplateIds": ["65f1a2b3c4d5e6f7a8b9c0d2"]
  }'
