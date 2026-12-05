export function formatBdt(poisha, showDecimalsIfNonZero = true) {
    const num = Number(poisha || 0);
    const negative = num < 0;
    const abs = Math.abs(Math.trunc(num));
    const bdt = Math.floor(abs / 100);
    const rem = abs % 100;

    const str = String(bdt);
    let formattedInt = str;
    if (str.length > 3) {
        const lastThree = str.slice(-3);
        const rest = str.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ',');
        formattedInt = `${rest},${lastThree}`;
    }

    const decimal = rem > 0 && showDecimalsIfNonZero ? `.${String(rem).padStart(2, '0')}` : '';
    return `${negative ? '-৳' : '৳'}${formattedInt}${decimal}`;
}

export function poishaToBdt(poisha) {
    const num = Number(poisha || 0);
    const rem = Math.abs(Math.trunc(num)) % 100;
    const whole = Math.floor(Math.abs(Math.trunc(num)) / 100);
    const sign = num < 0 ? '-' : '';
    return rem === 0 ? `${sign}${whole}` : `${sign}${whole}.${String(rem).padStart(2, '0')}`;
}
