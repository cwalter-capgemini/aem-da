const DEFAULT_SOURCE = '/library/blocks.json';

/**
 * Resolves the sheet URL from the block content.
 * Authors may put a link (or a plain path) to a sheet in the first cell;
 * otherwise the default library sheet is used.
 * @param {Element} block
 * @returns {string} same-origin path to the JSON sheet
 */
function getSource(block) {
  const link = block.querySelector('a[href]');
  const text = block.textContent.trim();
  const raw = link ? link.getAttribute('href') : text;
  // ignore free text such as a caption; only accept paths and URLs
  if (!raw || !/^(\/|https?:\/\/)/.test(raw)) return DEFAULT_SOURCE;
  try {
    const { pathname } = new URL(raw, window.location.href);
    return pathname.endsWith('.json') ? pathname : `${pathname.replace(/\/$/, '')}.json`;
  } catch (e) {
    return DEFAULT_SOURCE;
  }
}

/**
 * Turns a sheet path into a link that works on every environment
 * (localhost, .aem.page, .aem.live) by dropping the host.
 * @param {string} path
 * @returns {string}
 */
function toLocalHref(path) {
  try {
    const url = new URL(path, window.location.href);
    return `${url.pathname}${url.search}${url.hash}`;
  } catch (e) {
    return path;
  }
}

/**
 * Reads rows from a single-sheet or multi-sheet JSON response.
 * @param {object} json
 * @returns {object[]}
 */
function getRows(json) {
  if (Array.isArray(json?.data)) return json.data;
  const names = json?.[':names'];
  if (Array.isArray(names)) {
    const first = names.find((n) => Array.isArray(json[n]?.data));
    if (first) return json[first].data;
  }
  return [];
}

function showMessage(block, message) {
  const p = document.createElement('p');
  p.className = 'block-list-message';
  p.textContent = message;
  block.replaceChildren(p);
}

export default async function decorate(block) {
  const source = getSource(block);
  block.replaceChildren();

  let rows;
  try {
    const resp = await fetch(source);
    if (!resp.ok) throw new Error(`${resp.status}`);
    rows = getRows(await resp.json());
  } catch (e) {
    showMessage(block, 'The block list could not be loaded.');
    return;
  }

  const items = rows
    .map((row) => ({
      name: (row.name || row.Name || '').trim(),
      path: (row.path || row.Path || '').trim(),
      description: (row.description || row.Description || '').trim(),
    }))
    .filter((item) => item.name && item.path)
    .sort((a, b) => a.name.localeCompare(b.name));

  if (!items.length) {
    showMessage(block, 'No blocks are listed yet.');
    return;
  }

  const ul = document.createElement('ul');
  items.forEach(({ name, path, description }) => {
    const li = document.createElement('li');
    const a = document.createElement('a');
    a.href = toLocalHref(path);
    a.textContent = name;
    const title = document.createElement('h3');
    title.append(a);
    li.append(title);
    if (description) {
      const p = document.createElement('p');
      p.textContent = description;
      li.append(p);
    }
    ul.append(li);
  });
  block.append(ul);
}
