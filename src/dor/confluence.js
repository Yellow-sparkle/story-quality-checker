/**
 * Find and read the team's Definition of Ready page in Confluence, as the user.
 *
 * Zero configuration: the page is any Confluence page with the label
 * `story-dor` that the person running the check can read. Both calls run with
 * asUser(), so a page the user cannot see is never used (PRD F2.7).
 *
 * Scopes (read only, confirmed against the Confluence REST docs on 2 Dec 2026):
 *   search:confluence      GET /wiki/rest/api/search   (CQL search, v1)
 *   read:page:confluence   GET /wiki/api/v2/pages/{id} (page body, v2)
 *
 * Never throws, except for the asUser consent error (see the catch). Every
 * other failure falls back to the universal checks:
 *   { status: 'found', title, lines, pageCount, pageId, lastModified }
 *   { status: 'none' }            no page with the label (or none the user can see)
 *   { status: 'empty', title }    the newest labeled page has no list items
 *   { status: 'no-permission' }   Confluence refused the user (401/403)
 *   { status: 'error', reason }   anything else (Confluence down, bad JSON, ...)
 */
import api, { route } from '@forge/api';
import { parseDor } from './lines.js';

export const DOR_LABEL = 'story-dor';

// Newest edit first, so with two labeled pages the most recently edited one wins.
const CQL = `label = "${DOR_LABEL}" and type = page order by lastmodified desc`;

export async function findTeamDor(requester = api.asUser()) {
  try {
    const search = await requester.requestConfluence(
      route`/wiki/rest/api/search?cql=${CQL}&limit=10`,
      { headers: { Accept: 'application/json' } },
    );
    if (search.status === 401 || search.status === 403) return { status: 'no-permission' };
    if (!search.ok) return { status: 'error', reason: `search ${search.status}` };
    const body = await search.json();
    const pages = (body.results || []).filter((r) => r.content && r.content.id && (r.content.type || 'page') === 'page');
    if (pages.length === 0) return { status: 'none' };

    const newest = pages[0];
    const pageId = String(newest.content.id);
    const page = await requester.requestConfluence(
      route`/wiki/api/v2/pages/${pageId}?body-format=atlas_doc_format`,
      { headers: { Accept: 'application/json' } },
    );
    if (page.status === 401 || page.status === 403) return { status: 'no-permission' };
    if (page.status === 404) return { status: 'none' };
    if (!page.ok) return { status: 'error', reason: `page ${page.status}` };
    const pageJson = await page.json();
    const title = pageJson.title || newest.content.title || newest.title || 'Team DoR';
    const adf = pageJson.body && pageJson.body.atlas_doc_format && pageJson.body.atlas_doc_format.value;
    const lines = parseDor(adf);
    if (lines.length === 0) return { status: 'empty', title, pageId };
    return {
      status: 'found',
      title,
      lines,
      pageCount: pages.length,
      pageId,
      lastModified: (pageJson.version && pageJson.version.createdAt) || newest.lastModified || null,
    };
  } catch (err) {
    // asUser() throws NEEDS_AUTHENTICATION_ERR when the user has not yet allowed
    // the app to act for them. Forge turns an uncaught one into the consent
    // prompt, so it is passed on, the same as the Jira read.
    if (err && err.name === 'NEEDS_AUTHENTICATION_ERR') throw err;
    console.error(`DoR lookup failed: ${err && err.name}`);
    return { status: 'error', reason: (err && err.name) || 'unknown' };
  }
}
