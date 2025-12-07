import http from 'k6/http';
import { check, sleep } from 'k6';

export const options = {
  vus: 20,
  duration: '1s',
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
      value: 5,
      meta: 'load-test',
    },
  });

  const res = http.post(`${BASE_URL}/publish/manual-retry`, payload, {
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
