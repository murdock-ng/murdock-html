/*
 * Copyright (C) 2021 Inria
 *
 * Licensed to the Apache Software Foundation (ASF) under one
 * or more contributor license agreements.  See the NOTICE file
 * distributed with this work for additional information
 * regarding copyright ownership.  The ASF licenses this file
 * to you under the Apache License, Version 2.0 (the
 * "License"); you may not use this file except in compliance
 * with the License.  You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing,
 * software distributed under the License is distributed on an
 * "AS IS" BASIS, WITHOUT WARRANTIES OR CONDITIONS OF ANY
 * KIND, either express or implied.  See the License for the
 * specific language governing permissions and limitations
 * under the License.
 *
 * Author: Alexandre Abadie <alexandre.abadie@inria.fr>
 */

import { fireEvent, render, screen } from '@testing-library/react'
import { DateCol, LoadingSpinner, RuntimeCol, ShowMore } from '../components'

test('loading spinner', async () => {
    render(<LoadingSpinner />);
    expect(screen.getByText('Loading...')).toBeDefined();
})

let value = 0;

test('show more button', async () => {
    const callback = () => { value = 42; };
    render(<ShowMore onclick={callback} />);
    expect(await screen.findByText('Show more')).toBeDefined();
    fireEvent.click(await screen.findByText('Show more'))
    expect(value).toBe(42);
})

test('date column', async () => {
    const date = new Date(123456000);
    render(<DateCol date={date} />);
    expect(screen.getByText(`${date.toLocaleString()}`)).toBeDefined();
})

test('runtime column', async () => {
    render(<RuntimeCol runtime="42.3" />);
    expect(screen.getByText("42.3")).toBeDefined();
})
