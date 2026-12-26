import { http, HttpResponse } from 'msw';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import Murdock from '../Murdock';
import { failure, job, result } from './jobs';
import { server } from './server';

const application = { jobs: [{ ...result, application: 'tests/unittests', runtime: 10 }, { ...failure, runtime: 20 }], failures: [failure] };

test.each(['builds', 'tests'])('the %s of an application are displayed', async (type) => {
    server.use(http.get(`/results/${job.uid}/output/${type}/tests/unittests/app.json`, () => HttpResponse.json(application)));
    window.history.replaceState(null, '', `/details/${job.uid}/${type}/tests:unittests`);
    render(<Murdock />);
    expect(await screen.findByText(`Failed ${type} (1/2)`)).toBeInTheDocument();
    await waitFor(() => expect(document.title).toBe(`Murdock - tests/unittests ${type}`));
    expect(screen.getAllByRole('cell').map(cell => cell.textContent)).toEqual(['15.00', '10.00', '20.00', '30.00']);
    expect(screen.getAllByText('nrf52840dk:gnu')).toHaveLength(2);
    await userEvent.type(screen.getByPlaceholderText(`Filter ${type}`), 'native');
    expect(screen.getAllByText('nrf52840dk:gnu')).toHaveLength(1);
    expect(screen.getByText('native64:gnu')).toBeInTheDocument();
});

test('the button goes back to the previous page', async () => {
    window.history.replaceState(null, '', '/');
    window.history.pushState(null, '', `/details/${job.uid}/builds/tests:unittests`);
    server.use(http.get('/results/*', () => HttpResponse.json(application)));
    render(<Murdock />);
    await userEvent.click(await screen.findByText('Back to job builds'));
    expect(await screen.findByText('No job matching')).toBeInTheDocument();
    expect(window.location.pathname).toBe('/');
});
