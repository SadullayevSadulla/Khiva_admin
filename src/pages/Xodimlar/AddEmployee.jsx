import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { message } from 'antd';
import { UploadOutlined, SaveOutlined, ArrowLeftOutlined } from '@ant-design/icons';
import { Trash2 } from 'lucide-react';
import api from '../../api';
import './add-employee.css';

export default function AddEmployee() {
  const navigate = useNavigate();
  const [lang, setLang] = useState('uz');
  const [loading, setLoading] = useState(false);

  const [imageUrl, setImageUrl] = useState('');
  const [imagePreview, setImagePreview] = useState('');
  const [imgUploading, setImgUploading] = useState(false);

  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    middleName: '',
    birthDate: '',
    position: { uz: '', ru: '', en: '' },
  });

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handlePositionChange = (e) => {
    const { value } = e.target;
    setFormData((prev) => ({
      ...prev,
      position: {
        ...prev.position,
        [lang]: value,
      },
    }));
  };

  const handleImageChange = async (e) => {
    const file = e.target.files && e.target.files[0];
    e.target.value = '';
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      message.error("Rasm hajmi 5MB dan oshmasligi kerak!");
      return;
    }

    setImagePreview(URL.createObjectURL(file));

    const uploadData = new FormData();
    uploadData.append('file', file);

    try {
      setImgUploading(true);
      const res = await api.post('/api/admin/upload', uploadData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      let uploadedUrl = '';
      if (res.data?.files && res.data.files.length > 0) {
        uploadedUrl = res.data.files[0].url;
      } else {
        uploadedUrl = res.data?.url || res.data?.data?.url || '';
      }

      if (uploadedUrl) {
        setImageUrl(uploadedUrl);
        message.success("Rasm serverga muvaffaqiyatli yuklandi!");
      } else {
        message.error("Serverdan rasm manzili kelmadi!");
        setImageUrl('');
      }
    } catch (err) {
      console.error("Rasm yuklashda xatolik:", err);
      message.error("Rasmni serverga yuklab bo'lmadi! Tarmoq yoki CORS xatosi.");
      setImageUrl('');
    } finally {
      setImgUploading(false);
    }
  };

  const handleRemoveImage = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setImagePreview('');
    setImageUrl('');
  };

  const handleImageDelete = async () => {
    try {
      setLoading(true);
      await api.delete('/api/admin/upload', { data: { url: imageUrl } });

      setImageUrl('');
      setImagePreview('');
      message.success("Rasm muvaffaqiyatli o'chirildi!");
    } catch (err) {
      console.error("Rasmni o'chirishda xatolik:", err);
      message.error("Rasmni o'chirib bo'lmadi! Tarmoq yoki server xatosi.");
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!formData.position.uz || !formData.position.ru || !formData.position.en) {
      message.error("Iltimos, lavozimni barcha tillarda (UZ, RU, EN) kiriting!");
      return;
    }

    if (!imageUrl) {
      message.error("Iltimos, avval rasmni tanlang va serverga to'liq yuklanishini kuting!");
      return;
    }

    setLoading(true);

    try {
      const fullName = `${formData.lastName} ${formData.firstName} ${formData.middleName || ''}`.trim();

      const payload = {
        fullName: fullName,
        birthDate: formData.birthDate,
        position: formData.position,
        images: [
          {
            url: imageUrl,
            mainImage: true,
            isGallery: false,
          },
        ],
      };

      await api.post('/api/admin/employee', payload);

      message.success("Xodim muvaffaqiyatli qo'shildi!");
      navigate('/xodimlar');
    } catch (err) {
      console.error("Server xatosi:", err.response?.data || err.message);
      const errorMsg = err.response?.data?.error || err.response?.data?.message || "Xodim qo'shishda xatolik yuz berdi!";
      message.error(errorMsg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="add-employee-page">
      <div className="back-btn" onClick={() => navigate('/xodimlar')}>
        <ArrowLeftOutlined /> Qaytish
      </div>

      <div className="form-card">
        <form onSubmit={handleSubmit}>
          <div className="form-grid-3">
            <div className="input-group">
              <label>Ism</label>
              <input
                type="text"
                name="firstName"
                value={formData.firstName}
                onChange={handleChange}
                placeholder="Namuna: Sadulla"
                required
              />
            </div>
            <div className="input-group">
              <label>Familiya</label>
              <input
                type="text"
                name="lastName"
                value={formData.lastName}
                onChange={handleChange}
                placeholder="Namuna: Sadullayev"
                required
              />
            </div>
            <div className="input-group">
              <label>Otasining ismi</label>
              <input
                type="text"
                name="middleName"
                value={formData.middleName}
                onChange={handleChange}
                placeholder="Namuna: Nazar o'gli"
              />
            </div>
          </div>
          <div className="form-grid-2">
            <div className="input-group">
              <label>Tug'ilgan kuni va oyi</label>
              <input
                type="date"
                name="birthDate"
                value={formData.birthDate}
                onChange={handleChange}
                required
              />
            </div>

            <div className="input-group">
              <div className="label-with-langs">
                <label>Lavozimi (UZ, RU, EN to'ldiring)</label>
                <div className="lang-switcher">
                  <span className={lang === 'uz' ? 'active' : ''} onClick={() => setLang('uz')}>uz</span>
                  <span className={lang === 'ru' ? 'active' : ''} onClick={() => setLang('ru')}>ru</span>
                  <span className={lang === 'en' ? 'active' : ''} onClick={() => setLang('en')}>en</span>
                </div>
              </div>
              <input
                type="text"
                value={formData.position[lang]}
                onChange={handlePositionChange}
                placeholder={`${lang.toUpperCase()} tilida lavozimni kiriting`}
                required
              />
            </div>
          </div>
          <div className="input-group">
            <label>Rasmi</label>
            <label className="file-upload-box" style={{ justifyContent: imagePreview ? 'flex-start' : 'center' }}>
              <input type="file" accept="image/png, image/jpeg, image/webp" onChange={handleImageChange} hidden disabled={imgUploading} />
              {imagePreview ? (
                <div style={{ display: 'flex', alignItems: 'center', gap: '16px', width: '100%', paddingLeft: '10px' }}>
                  <img
                    src={imagePreview}
                    alt="Preview"
                    style={{ width: '60px', height: '60px', objectFit: 'cover', borderRadius: '8px', border: '1px solid var(--line)', opacity: imgUploading ? 0.5 : 1 }}
                  />
                  <span style={{ color: imgUploading ? 'var(--teal)' : (imageUrl ? 'var(--ok)' : 'var(--danger)'), fontWeight: 500, fontSize: '14px' }}>
                    {imgUploading ? 'Rasm serverga yuklanmoqda, kuting...' : (imageUrl ? 'Rasm serverga yuklandi!' : 'Yuklashda xato, rasmni qayta tanlang')}
                  </span>
                  <button
                    type="button"
                    onClick={handleImageDelete}
                    className="delete-image-btn"
                    disabled={imgUploading}
                    style={{ marginLeft: 'auto', background: 'none', border: 'none', cursor: 'pointer' }}
                    title="Rasmni o'chirish"
                  >
                    <Trash2 style={{ color: 'var(--danger)', fontSize: '18px' }} />
                  </button>
                </div>
              ) : (
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <UploadOutlined style={{ fontSize: '20px', color: 'var(--teal)' }} />
                  <span className="upload-title">Rasm tanlang</span>
                </div>
              )}
            </label>
          </div>

          <div className="form-footer">
            <button type="submit" className="save-btn" disabled={loading || imgUploading}>
              <SaveOutlined /> {loading ? 'Saqlanmoqda...' : 'Saqlash'}
            </button>
          </div>

        </form>
      </div>
    </div>
  );
}