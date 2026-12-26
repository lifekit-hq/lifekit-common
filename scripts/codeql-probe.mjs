// Scratch probe for the CodeQL queue gate: one js/code-injection alert at medium or higher. Removed in the next commit.
import {createServer} from 'node:http';

createServer((req, res) => {
  res.end(String(eval(req.url)));
}).listen(0);
