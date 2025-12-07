import http from 'k6/http';
import { check, sleep } from 'k6';

export const options = {
  vus: 1,
  duration: '5s',
  thresholds: {
    http_req_duration: ['p(95)<500'],
  },
};

const BASE_URL = 'http://localhost:3333';

export default function () {
  const payload = JSON.stringify({
    jobId: `job-${__ITER}-${Date.now()}`,
    source: 'k6',
    payload: {
      value: Math.floor(Math.random() * 10) + 1,
      meta: 'load-test',
    },
  });

  const res = http.post(`${BASE_URL}/publish/auto-retry`, payload, {
    headers: { 'Content-Type': 'application/json' },
  });

  check(res, {
    'status is 201 or 200': (r) => r.status === 200 || r.status === 201,
    'response has entryId': (r) => {
      try {
        const body = r.json();
        return typeof body.entryId === 'string';
      } catch {
        return false;
      }
    },
  });

  sleep(1);
}
