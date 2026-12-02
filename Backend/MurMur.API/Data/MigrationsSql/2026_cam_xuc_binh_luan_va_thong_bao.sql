-- Migration idempotent cho tính năng cảm xúc bình luận và thông báo cảm xúc bình luận
CREATE TABLE IF NOT EXISTS cam_xuc_binh_luan (
    ma_binh_luan uuid NOT NULL,
    ma_nguoi_dung uuid NOT NULL,
    bieu_tuong character varying(16) NOT NULL,
    ngay_tao timestamp with time zone NOT NULL DEFAULT now(),
    CONSTRAINT pk_cam_xuc_binh_luan PRIMARY KEY (ma_binh_luan, ma_nguoi_dung),
    CONSTRAINT ck_cam_xuc_binh_luan_bieu_tuong CHECK (CHAR_LENGTH(BTRIM(bieu_tuong)) > 0),
    CONSTRAINT fk_cam_xuc_binh_luan_binh_luan FOREIGN KEY (ma_binh_luan)
        REFERENCES binh_luan (ma_binh_luan) ON DELETE CASCADE,
    CONSTRAINT fk_cam_xuc_binh_luan_nguoi_dung FOREIGN KEY (ma_nguoi_dung)
        REFERENCES nguoi_dung (ma_nguoi_dung) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS ix_cam_xuc_binh_luan_ma_binh_luan
    ON cam_xuc_binh_luan (ma_binh_luan);

CREATE INDEX IF NOT EXISTS "IX_cam_xuc_binh_luan_ma_nguoi_dung"
    ON cam_xuc_binh_luan (ma_nguoi_dung);

ALTER TABLE thong_bao DROP CONSTRAINT IF EXISTS ck_thong_bao_loai_va_doi_tuong;
ALTER TABLE thong_bao ADD CONSTRAINT ck_thong_bao_loai_va_doi_tuong CHECK (
    (loai_thong_bao = 'theo_doi' AND ma_bai_viet IS NULL AND ma_binh_luan IS NULL AND ma_luot_chia_se IS NULL)
    OR (loai_thong_bao = 'thich_bai_viet' AND ma_bai_viet IS NOT NULL AND ma_binh_luan IS NULL AND ma_luot_chia_se IS NULL)
    OR (loai_thong_bao IN ('binh_luan_bai_viet', 'tra_loi_binh_luan', 'cam_xuc_binh_luan') AND ma_bai_viet IS NOT NULL AND ma_binh_luan IS NOT NULL AND ma_luot_chia_se IS NULL)
    OR (loai_thong_bao = 'chia_se_bai_viet' AND ma_bai_viet IS NOT NULL AND ma_binh_luan IS NULL AND ma_luot_chia_se IS NOT NULL)
);
