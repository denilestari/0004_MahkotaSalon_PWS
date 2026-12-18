-- Data awal layanan MahkotaSalon
INSERT INTO public.layanan (nama_layanan, deskripsi, harga, durasi_menit)
SELECT data.nama,
    data.deskripsi,
    data.harga,
    data.durasi
FROM (
        VALUES ('Haircut', 'Layanan potong rambut', 35000, 30),
            (
                'Creambath',
                'Perawatan rambut dan kulit kepala',
                75000,
                60
            ),
            (
                'Hair Spa',
                'Perawatan kesehatan rambut',
                100000,
                60
            ),
            (
                'Hair Coloring',
                'Layanan pewarnaan rambut',
                150000,
                120
            ),
            (
                'Hair Smoothing',
                'Perawatan meluruskan rambut',
                250000,
                180
            ),
            ('Manicure', 'Perawatan kuku tangan', 50000, 45),
            ('Pedicure', 'Perawatan kuku kaki', 50000, 45)
    ) AS data(nama, deskripsi, harga, durasi)
WHERE NOT EXISTS (
        SELECT 1
        FROM public.layanan l
        WHERE l.nama_layanan = data.nama
    );
-- Data jadwal untuk 14 hari ke depan
INSERT INTO public.jadwal (tanggal, jam_mulai, jam_selesai, kuota, tersedia)
SELECT (NOW() AT TIME ZONE 'Asia/Jakarta')::DATE + hari,
    waktu.jam_mulai,
    waktu.jam_selesai,
    3,
    TRUE
FROM generate_series(1, 14) AS g(hari)
    CROSS JOIN (
        VALUES (TIME '09:00', TIME '11:00'),
            (TIME '11:00', TIME '13:00'),
            (TIME '13:00', TIME '15:00'),
            (TIME '15:00', TIME '17:00')
    ) AS waktu(jam_mulai, jam_selesai)
WHERE NOT EXISTS (
        SELECT 1
        FROM public.jadwal j
        WHERE j.tanggal = (NOW() AT TIME ZONE 'Asia/Jakarta')::DATE + hari
            AND j.jam_mulai = waktu.jam_mulai
            AND j.jam_selesai = waktu.jam_selesai
    );