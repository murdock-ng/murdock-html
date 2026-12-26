import { http, HttpResponse } from 'msw';
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { JobOutput } from '../JobOutput';
import { server } from './server';

const runningJob = { uid: '123', state: 'running', output: 'line 1\n' };

test('the output of a finished job is fetched', async () => {
    server.use(http.get('/results/123/output.txt', () => HttpResponse.text('job output')));
    render(<JobOutput job={{ uid: '123', state: 'passed', output_text_url: '/results/123/output.txt' }} />);
    expect(await screen.findByText('job output')).toBeInTheDocument();
});

test('the output of a running job is updated', () => {
    const { rerender } = render(<JobOutput job={runningJob} output={'line 1\n'} />);
    expect(screen.getByText('line 1')).toBeInTheDocument();
    rerender(<JobOutput job={runningJob} output={'line 1\nline 2\n'} />);
    expect(screen.getByText(/line 2/)).toBeInTheDocument();
});

test('nothing is displayed without output', () => {
    const { container } = render(<JobOutput job={{ ...runningJob, output: '' }} output="" />);
    expect(container).toBeEmptyDOMElement();
});

test('the scroll buttons depend on the position', async () => {
    render(<JobOutput job={runningJob} output={runningJob.output} />);
    const topButton = screen.getByTitle('Go to top');
    const bottomButton = screen.getByTitle('Go to bottom');
    const scrollable = screen.getByText('line 1').parentElement;
    Object.defineProperties(scrollable, { scrollHeight: { value: 1000 }, clientHeight: { value: 500 } });
    scrollable.scrollTo = vi.fn();
    expect(topButton).toHaveClass('invisible');
    expect(bottomButton).not.toHaveClass('invisible');

    fireEvent.scroll(scrollable, { target: { scrollTop: 250 } });
    expect(topButton).not.toHaveClass('invisible');
    expect(bottomButton).not.toHaveClass('invisible');

    // The position is not an integer when the page is zoomed
    fireEvent.scroll(scrollable, { target: { scrollTop: 499.6 } });
    expect(topButton).not.toHaveClass('invisible');
    expect(bottomButton).toHaveClass('invisible');

    fireEvent.scroll(scrollable, { target: { scrollTop: 0 } });
    expect(topButton).toHaveClass('invisible');
    expect(bottomButton).not.toHaveClass('invisible');

    await userEvent.click(bottomButton);
    expect(scrollable.scrollTo).toHaveBeenLastCalledWith({ top: 1000, behavior: 'smooth' });
    await userEvent.click(topButton);
    expect(scrollable.scrollTo).toHaveBeenLastCalledWith({ top: 0, behavior: 'smooth' });
});
