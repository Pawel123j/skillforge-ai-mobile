"""Regression tests for React hydration error #418 on the static web export.

Every screen is opened by a direct link (a fresh page load, so React has to
hydrate that route's pre-rendered HTML) and tasks are created and edited
afterwards, all without a page error.
"""
import pytest
from pathlib import Path
from playwright.sync_api import expect
from browser_support import browser, static_site, resolve_static_route

REPO = Path(__file__).resolve().parents[1]
DIST = REPO / 'dist'

DIRECT_LINKS = {
    '/': 'Welcome back, Alex 👋',
    '/dashboard': 'Welcome back, Alex 👋',
    '/tasks': 'My Tasks',
    '/roadmap': None,
    '/projects': None,
    '/mentor': None,
    '/profile': None,
    '/onboarding': None,
    '/auth/login': None,
    '/auth/register': None,
    '/lesson/unknown-lesson': 'Lesson unavailable. Go back and choose another lesson.',
    '/module/unknown': None,
    '/quiz/unknown': None,
    '/no-such-page': None,
}


@pytest.fixture(scope='module')
def site():
    with static_site(DIST) as url, browser() as b:
        yield url, b


def open_page(b, url):
    page = b.new_page(viewport={'width': 390, 'height': 844})
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.goto(url)
    return page, errors


def test_static_server_serves_each_routes_own_html():
    assert resolve_static_route(DIST, '/') == '/index.html'
    assert resolve_static_route(DIST, '/tasks') == '/tasks.html'
    assert resolve_static_route(DIST, '/lesson/unknown-lesson') == '/lesson/[id].html'
    assert resolve_static_route(DIST, '/quiz/js-basics') == '/quiz/[moduleId].html'
    assert resolve_static_route(DIST, '/no-such-page') == '/+not-found.html'


@pytest.mark.parametrize('route', DIRECT_LINKS)
def test_direct_link_hydrates_without_errors(site, route):
    url, b = site
    page, errors = open_page(b, url + route)
    expected = DIRECT_LINKS[route]
    if expected:
        expect(page.get_by_text(expected, exact=True)).to_be_visible()
    page.wait_for_load_state('networkidle')
    page.wait_for_timeout(500)
    page.close()
    assert not errors, errors


def test_create_and_edit_task_after_direct_link(site):
    url, b = site
    page, errors = open_page(b, url + '/tasks')
    expect(page.get_by_text('My Tasks', exact=True)).to_be_visible()

    page.get_by_role('button', name='+ New Task', exact=True).click()
    page.get_by_placeholder('e.g. Complete CSS Flexbox exercise').fill('Hydration regression task')
    page.get_by_role('button', name='Create Task', exact=True).click()
    expect(page.get_by_role('button', name='Edit Hydration regression task', exact=True)).to_be_visible()

    page.get_by_role('button', name='Edit Hydration regression task', exact=True).click()
    page.get_by_placeholder('e.g. Complete CSS Flexbox exercise').fill('Hydration task edited')
    page.get_by_role('button', name='Update Task', exact=True).click()
    edit = page.get_by_role('button', name='Edit Hydration task edited', exact=True)
    expect(edit).to_be_visible()
    expect(page.get_by_text('Hydration regression task', exact=True)).to_have_count(0)

    # The status button sits beside the edit button, not inside it: changing
    # the status must not open the edit form.
    page.get_by_role('button', name='Change Hydration task edited to In Progress', exact=True).click()
    expect(page.get_by_role('button', name='Change Hydration task edited to Done', exact=True)).to_be_visible()
    expect(page.get_by_role('button', name='Update Task', exact=True)).to_have_count(0)

    # A <button> inside a <button> is invalid HTML; in pre-rendered markup the
    # browser splits it and hydration fails with #418.
    assert page.locator('button button').count() == 0
    page.close()
    assert not errors, errors


def test_cards_never_nest_buttons(site):
    url, b = site
    for route, ready in (('/tasks', 'My Tasks'), ('/projects', None)):
        page, errors = open_page(b, url + route)
        if ready:
            expect(page.get_by_text(ready, exact=True)).to_be_visible()
        page.wait_for_load_state('networkidle')
        page.wait_for_timeout(500)
        assert page.locator('button').count() > 0, route
        assert page.locator('button button').count() == 0, route
        page.close()
        assert not errors, (route, errors)
